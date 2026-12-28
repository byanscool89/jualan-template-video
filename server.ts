import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import {
  convertStaticQrisToDynamic,
  isValidOrderCode,
  mapMidtransStatus,
} from './src/utils/qrisDynamic.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProductionBuild = process.env.NODE_ENV === 'production';

// In-memory verified webhook status cache (cleared on restart; Midtrans status API is always primary truth)
const verifiedWebhookStatuses = new Map<
  string,
  { status: 'pending' | 'paid' | 'cancelled'; transactionStatus: string; updatedAt: number }
>();

function getMidtransConfig() {
  const serverKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  const isProd = String(process.env.MIDTRANS_IS_PRODUCTION || 'false').toLowerCase() === 'true';
  const baseUrl = isProd
    ? 'https://api.midtrans.com'
    : 'https://api.sandbox.midtrans.com';
  return { serverKey, isProd, baseUrl, enabled: serverKey.length > 0 };
}

function getStaticQrisPayload(): string {
  return (process.env.QRIS_STATIC_PAYLOAD || '').trim();
}

function getGatewayMode(): {
  mode: 'midtrans' | 'static-qris' | 'manual';
  isProduction: boolean;
} {
  const midtrans = getMidtransConfig();
  if (midtrans.enabled) {
    return { mode: 'midtrans', isProduction: midtrans.isProd };
  }
  if (getStaticQrisPayload().length >= 40) {
    return { mode: 'static-qris', isProduction: true };
  }
  return { mode: 'manual', isProduction: false };
}

function buildMidtransAuthHeader(serverKey: string): string {
  return `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`;
}

async function createApp() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '256kb' }));

  // 1. Payment gateway capability check (never returns secret keys)
  app.get('/api/qris/config', (_req: Request, res: Response) => {
    const info = getGatewayMode();
    res.json(info);
  });

  // 2. Create real QRIS payment (Midtrans Core API OR Merchant Static-to-Dynamic QRIS)
  app.post('/api/qris/create', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        orderCode?: unknown;
        amount?: unknown;
        customer?: {
          name?: unknown;
          email?: unknown;
          whatsapp?: unknown;
        };
        items?: Array<{ id?: unknown; title?: unknown; price?: unknown }>;
      };

      const orderCode = typeof body.orderCode === 'string' ? body.orderCode.trim() : '';
      const amount = Number(body.amount);
      const customerName =
        typeof body.customer?.name === 'string' ? body.customer.name.trim().slice(0, 80) : '';
      const customerEmail =
        typeof body.customer?.email === 'string' ? body.customer.email.trim().slice(0, 120) : '';
      const customerPhone =
        typeof body.customer?.whatsapp === 'string'
          ? body.customer.whatsapp.replace(/[^0-9+]/g, '').slice(0, 20)
          : '';

      if (!isValidOrderCode(orderCode)) {
        res.status(400).json({ error: 'Format kode pesanan tidak valid.' });
        return;
      }
      if (!Number.isFinite(amount) || amount < 1000 || amount > 50000000) {
        res.status(400).json({ error: 'Nominal pembayaran harus antara Rp1.000 – Rp50.000.000.' });
        return;
      }
      if (customerName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
        res.status(400).json({ error: 'Data pembeli (nama & email) tidak valid.' });
        return;
      }

      const midtrans = getMidtransConfig();

      // Mode A: Real Midtrans Core API QRIS
      if (midtrans.enabled) {
        const sanitizedItems = Array.isArray(body.items)
          ? body.items.slice(0, 20).map((item, idx) => ({
              id: String(item.id || `item-${idx}`).slice(0, 50),
              name: String(item.title || 'Template Video').slice(0, 50),
              price: Math.max(0, Math.round(Number(item.price || 0))),
              quantity: 1,
            }))
          : [];

        const itemsSum = sanitizedItems.reduce((acc, it) => acc + it.price, 0);
        const grossAmount = Math.round(amount);

        const chargePayload: Record<string, unknown> = {
          payment_type: 'qris',
          transaction_details: {
            order_id: orderCode,
            gross_amount: grossAmount,
          },
          customer_details: {
            first_name: customerName,
            email: customerEmail,
            phone: customerPhone,
          },
          qris: {
            acquirer: 'gopay',
          },
          custom_expiry: {
            expiry_duration: 15,
            unit: 'minute',
          },
        };

        // Include item_details only when exact sum matches grossAmount (Midtrans requirement)
        if (sanitizedItems.length > 0 && itemsSum === grossAmount) {
          chargePayload.item_details = sanitizedItems;
        }

        const upstream = await fetch(`${midtrans.baseUrl}/v2/charge`, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: buildMidtransAuthHeader(midtrans.serverKey),
          },
          body: JSON.stringify(chargePayload),
        });

        const data = (await upstream.json()) as {
          status_code?: string;
          status_message?: string;
          transaction_id?: string;
          order_id?: string;
          qr_string?: string;
          expiry_time?: string;
          actions?: Array<{ name?: string; url?: string }>;
        };

        if (!upstream.ok || (data.status_code && !data.status_code.startsWith('2'))) {
          res.status(502).json({
            error:
              data.status_message ||
              'Gagal membuat tagihan QRIS di Midtrans. Periksa MIDTRANS_SERVER_KEY.',
          });
          return;
        }

        const qrAction = Array.isArray(data.actions)
          ? data.actions.find((a) => a.name === 'generate-qr-code')
          : undefined;

        res.json({
          mode: 'midtrans',
          isProduction: midtrans.isProd,
          orderCode,
          amount: grossAmount,
          reference: data.transaction_id || `MID-${orderCode}`,
          qrString: data.qr_string || '',
          qrImageUrl: qrAction?.url || '',
          expiryTime: data.expiry_time || null,
        });
        return;
      }

      // Mode B: Real Merchant Static-to-Dynamic QRIS
      const staticQris = getStaticQrisPayload();
      if (staticQris.length >= 40) {
        const dynamic = convertStaticQrisToDynamic(staticQris, Math.round(amount));
        res.json({
          mode: 'static-qris',
          isProduction: true,
          orderCode,
          amount: dynamic.amount,
          reference: `QRIS-MERCHANT-${orderCode}`,
          qrString: dynamic.payload,
          qrImageUrl: '',
          expiryTime: null,
        });
        return;
      }

      // Mode C: No payment gateway configured yet (honest manual admin verification)
      res.json({
        mode: 'manual',
        isProduction: false,
        orderCode,
        amount: Math.round(amount),
        reference: `MANUAL-${orderCode}`,
        qrString: '',
        qrImageUrl: '',
        expiryTime: null,
        message:
          'Gateway QRIS otomatis belum dikonfigurasi. Tambahkan MIDTRANS_SERVER_KEY atau QRIS_STATIC_PAYLOAD di menu Secrets, atau konfirmasi pesanan secara manual melalui Panel Admin.',
      });
    } catch (error) {
      console.error('QRIS create error:', error);
      res.status(500).json({
        error: 'Terjadi kesalahan server saat membuat tagihan QRIS.',
      });
    }
  });

  // 3. Check real payment status from Midtrans API (strictly validated orderCode)
  app.get('/api/qris/status/:orderCode', async (req: Request, res: Response) => {
    try {
      const orderCode = String(req.params.orderCode || '').trim();
      if (!isValidOrderCode(orderCode)) {
        res.status(400).json({ error: 'Kode pesanan tidak valid.' });
        return;
      }

      const cached = verifiedWebhookStatuses.get(orderCode);
      if (cached && cached.status === 'paid') {
        res.json({
          orderCode,
          status: 'paid',
          transactionStatus: cached.transactionStatus,
          verifiedByGateway: true,
        });
        return;
      }

      const midtrans = getMidtransConfig();
      if (!midtrans.enabled) {
        res.json({
          orderCode,
          status: 'pending',
          transactionStatus: 'manual_verification_required',
          verifiedByGateway: false,
        });
        return;
      }

      const upstream = await fetch(
        `${midtrans.baseUrl}/v2/${encodeURIComponent(orderCode)}/status`,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            Authorization: buildMidtransAuthHeader(midtrans.serverKey),
          },
        },
      );

      const data = (await upstream.json()) as {
        status_code?: string;
        transaction_status?: string;
      };

      if (!upstream.ok || data.status_code === '404') {
        res.json({
          orderCode,
          status: 'pending',
          transactionStatus: 'not_found',
          verifiedByGateway: false,
        });
        return;
      }

      const txStatus = String(data.transaction_status || 'pending');
      const mapped = mapMidtransStatus(txStatus);

      res.json({
        orderCode,
        status: mapped,
        transactionStatus: txStatus,
        verifiedByGateway: mapped === 'paid',
      });
    } catch (error) {
      console.error('QRIS status error:', error);
      res.status(500).json({ error: 'Gagal memeriksa status pembayaran QRIS.' });
    }
  });

  // 4. Midtrans Webhook Notification Receiver with SHA-512 signature verification
  app.post('/api/qris/webhook', (req: Request, res: Response) => {
    const midtrans = getMidtransConfig();
    if (!midtrans.enabled) {
      res.status(503).json({ error: 'Midtrans webhook belum aktif.' });
      return;
    }

    const body = req.body as {
      order_id?: unknown;
      status_code?: unknown;
      gross_amount?: unknown;
      signature_key?: unknown;
      transaction_status?: unknown;
    };

    const orderId = typeof body.order_id === 'string' ? body.order_id : '';
    const statusCode = typeof body.status_code === 'string' ? body.status_code : '';
    const grossAmount = typeof body.gross_amount === 'string' ? body.gross_amount : '';
    const signatureKey = typeof body.signature_key === 'string' ? body.signature_key : '';
    const txStatus =
      typeof body.transaction_status === 'string' ? body.transaction_status : 'pending';

    if (!isValidOrderCode(orderId) || !signatureKey) {
      res.status(400).json({ error: 'Payload webhook tidak valid.' });
      return;
    }

    const expectedHash = crypto
      .createHash('sha512')
      .update(`${orderId}${statusCode}${grossAmount}${midtrans.serverKey}`)
      .digest('hex');

    const sigBuf = Buffer.from(signatureKey, 'utf8');
    const expBuf = Buffer.from(expectedHash, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(403).json({ error: 'Signature webhook tidak valid.' });
      return;
    }

    verifiedWebhookStatuses.set(orderId, {
      status: mapMidtransStatus(txStatus),
      transactionStatus: txStatus,
      updatedAt: Date.now(),
    });

    res.json({ received: true });
  });

  // Mount Vite middleware in dev, or serve compiled dist/ in production
  if (!isProductionBuild) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`febyandev server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
