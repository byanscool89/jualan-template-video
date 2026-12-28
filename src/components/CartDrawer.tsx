import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  FolderHeart,
  LogIn,
  QrCode,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CartItem,
  OrderRecord,
  UserAccount,
  VideoTemplate,
} from '../types/store';
import {
  calculateCartSummary,
  formatIDR,
  formatTimecode,
  generateOrderCode,
  validateCheckoutForm,
} from '../utils/storeLogic';
import { QrisSvg } from './QrisSvg';

export type DrawerStep = 'cart' | 'checkout' | 'qris' | 'success';

interface LiveQrisResponse {
  mode: 'midtrans' | 'static-qris' | 'manual';
  isProduction: boolean;
  orderCode: string;
  amount: number;
  reference: string;
  qrString: string;
  qrImageUrl: string;
  expiryTime: string | null;
  message?: string;
}

interface CartDrawerProps {
  isOpen: boolean;
  initialStep: DrawerStep;
  items: CartItem[];
  templates: VideoTemplate[];
  orders: OrderRecord[];
  currentUser: UserAccount | null;
  onClose: () => void;
  onRemoveItem: (templateId: string) => void;
  onCreateOrder: (order: OrderRecord) => Promise<void>;
  onMarkOrderPaid: (order: OrderRecord) => Promise<void>;
  onOpenAuth: () => void;
  onGoToMyTemplates: () => void;
  onOpenStudio: (template: VideoTemplate) => void;
}

export function CartDrawer({
  isOpen,
  initialStep,
  items,
  templates,
  orders,
  currentUser,
  onClose,
  onRemoveItem,
  onCreateOrder,
  onMarkOrderPaid,
  onOpenAuth,
  onGoToMyTemplates,
  onOpenStudio,
}: CartDrawerProps) {
  const [step, setStep] = useState<DrawerStep>(initialStep);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);
  const [liveQris, setLiveQris] = useState<LiveQrisResponse | null>(null);
  const [countdownSec, setCountdownSec] = useState(900);
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep(initialStep);
      setFormErrors({});
      setSubmitError(null);
      setStatusMessage(null);
      setCopiedPayload(false);
      if (currentUser) {
        setName((prev) => prev || currentUser.displayName);
        setEmail((prev) => prev || currentUser.email);
      }
    }
  }, [isOpen, initialStep, currentUser]);

  // Reflect real-time Firestore order status changes (e.g. when Admin marks order paid!)
  useEffect(() => {
    if (!isOpen || step !== 'qris' || !activeOrder) return;
    const synced = orders.find((o) => o.id === activeOrder.id);
    if (synced && synced.status === 'paid') {
      setActiveOrder(synced);
      setStep('success');
    }
  }, [isOpen, step, activeOrder, orders]);

  // Countdown timer on QRIS step
  useEffect(() => {
    if (!isOpen || step !== 'qris') return;
    const timer = window.setInterval(() => {
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, step]);

  // Automatic real-time Midtrans settlement polling (every 5s) when Midtrans gateway is active
  useEffect(() => {
    if (!isOpen || step !== 'qris' || !activeOrder || liveQris?.mode !== 'midtrans') {
      return;
    }
    const poll = window.setInterval(() => {
      checkPaymentStatus(false);
    }, 5000);
    return () => window.clearInterval(poll);
  }, [isOpen, step, activeOrder, liveQris?.mode]);

  if (!isOpen) return null;

  const summary = calculateCartSummary(items, templates, appliedPromo);
  const resolvedItems = items
    .map((item) => templates.find((t) => t.id === item.templateId))
    .filter((t): t is VideoTemplate => Boolean(t));

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedPromo(promoInput.trim());
  };

  const handleGenerateQris = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!currentUser) {
      setSubmitError('Silakan masuk akun terlebih dahulu agar pesanan tersimpan di Firebase.');
      return;
    }

    const errors = validateCheckoutForm({ name, email, whatsapp });
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    setIsCreating(true);

    try {
      const nowMs = Date.now();
      const orderCode = generateOrderCode(nowMs);

      const response = await fetch('/api/qris/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderCode,
          amount: summary.total,
          customer: {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            whatsapp: whatsapp.trim(),
          },
          items: resolvedItems.map((t) => ({
            id: t.id,
            title: t.title,
            price: t.price,
          })),
        }),
      });

      const qrisData = (await response.json()) as LiveQrisResponse & {
        error?: string;
      };
      if (!response.ok) {
        setSubmitError(qrisData.error || 'Gagal membuat tagihan QRIS dari server.');
        return;
      }

      const newOrder: OrderRecord = {
        id: `ord-${nowMs}`,
        orderCode,
        buyerUid: currentUser.uid,
        buyerName: name.trim(),
        buyerEmail: email.trim().toLowerCase(),
        buyerWhatsapp: whatsapp.trim(),
        templateIds: resolvedItems.map((t) => t.id),
        templateTitles: resolvedItems.map((t) => t.title),
        totalAmount: summary.total,
        qrisReference: qrisData.reference || `QRIS-${orderCode}`,
        qrisPayload: qrisData.qrString || '',
        status: 'pending',
        createdAtMs: nowMs,
        storageSource: 'firebase',
      };

      await onCreateOrder(newOrder);
      setActiveOrder(newOrder);
      setLiveQris(qrisData);
      setCountdownSec(900);
      setStatusMessage(null);
      setStep('qris');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan pesanan. Pastikan akun Google/email sudah terverifikasi.',
      );
    } finally {
      setIsCreating(false);
    }
  };

  async function checkPaymentStatus(showFeedback = true) {
    if (!activeOrder || isCheckingStatus) return;
    setIsCheckingStatus(true);
    if (showFeedback) setStatusMessage(null);

    try {
      // Check real-time synced Firestore order first (handles Admin approval instantly)
      const synced = orders.find((o) => o.id === activeOrder.id);
      if (synced && synced.status === 'paid') {
        setActiveOrder(synced);
        setStep('success');
        return;
      }

      // Query real Midtrans status endpoint
      const res = await fetch(
        `/api/qris/status/${encodeURIComponent(activeOrder.orderCode)}`,
      );
      const data = (await res.json()) as {
        status?: 'pending' | 'paid' | 'cancelled';
        transactionStatus?: string;
        verifiedByGateway?: boolean;
      };

      if (data.verifiedByGateway && data.status === 'paid') {
        const paidOrder: OrderRecord = {
          ...activeOrder,
          status: 'paid',
          paidAtMs: Date.now(),
        };
        await onMarkOrderPaid(paidOrder);
        setActiveOrder(paidOrder);
        setStep('success');
        return;
      }

      if (showFeedback) {
        if (liveQris?.mode === 'midtrans') {
          setStatusMessage(
            'Pembayaran belum masuk di Midtrans. Setelah scan & bayar, klik cek ulang atau tunggu beberapa detik.',
          );
        } else {
          setStatusMessage(
            'Pesanan tercatat Menunggu Konfirmasi Admin. Template akan otomatis terbuka begitu Admin menandai Lunas.',
          );
        }
      }
    } catch {
      if (showFeedback) {
        setStatusMessage('Gagal mengecek status pembayaran. Silakan coba lagi.');
      }
    } finally {
      setIsCheckingStatus(false);
    }
  }

  const handleCopyReference = () => {
    if (!liveQris) return;
    const text = liveQris.qrString || liveQris.reference;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedPayload(true);
    window.setTimeout(() => setCopiedPayload(false), 2000);
  };

  const firstUnlockedTemplate = activeOrder
    ? templates.find((t) => t.id === activeOrder.templateIds[0])
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1c1917]/65"
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang dan Pembayaran QRIS febyandev"
    >
      <div
        className="w-full max-w-lg bg-[#f4efe4] border-l-2 border-[#1c1917] h-full flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#fffdf8] border-b-2 border-[#1c1917] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="w-9 h-9 border-2 border-[#1c1917] bg-[#f4efe4] flex items-center justify-center hover:bg-[#ebe3d2]"
                aria-label="Kembali ke keranjang"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#1c1917]">
                {step === 'cart' && 'Keranjang Belanja'}
                {step === 'checkout' && 'Checkout Pesanan'}
                {step === 'qris' && 'Pembayaran QRIS'}
                {step === 'success' && 'Pembayaran Lunas!'}
              </h2>
              <p className="font-mono text-xs text-[#57534e]">
                {step === 'cart' && `${resolvedItems.length} template dipilih`}
                {step === 'checkout' && 'Tersimpan langsung di Firebase Cloud'}
                {step === 'qris' &&
                  (liveQris?.mode === 'midtrans'
                    ? 'Midtrans QRIS · Verifikasi Real-Time'
                    : 'Pesanan Tersimpan · Verifikasi Pembayaran')}
                {step === 'success' && 'Template aktif di menu Template Saya'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 border-2 border-[#1c1917] bg-[#f4efe4] flex items-center justify-center hover:bg-[#ebe3d2]"
            aria-label="Tutup panel keranjang"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* STEP 1: CART */}
          {step === 'cart' && (
            <>
              {resolvedItems.length === 0 ? (
                <div className="retro-card p-8 text-center space-y-4">
                  <ShoppingBag
                    className="w-10 h-10 mx-auto text-[#57534e]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-display text-lg font-extrabold text-[#1c1917]">
                      Keranjang masih kosong
                    </p>
                    <p className="text-sm text-[#57534e]">
                      Pilih template video di katalog dulu, lalu checkout lewat QRIS.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="retro-btn-primary px-5 py-2.5 text-sm font-bold"
                  >
                    Lihat Katalog Template
                  </button>
                </div>
              ) : (
                <>
                  <ul className="space-y-3">
                    {resolvedItems.map((tpl) => (
                      <li
                        key={tpl.id}
                        className="retro-card-sm p-3.5 flex items-center gap-3.5"
                      >
                        <img
                          src={tpl.coverImage}
                          alt={tpl.title}
                          className="w-16 h-20 object-cover border-2 border-[#1c1917] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-mono text-[11px] font-bold text-[#0f6e68] uppercase">
                            {tpl.category} · {tpl.fps}FPS
                          </p>
                          <p className="font-display text-sm font-extrabold text-[#1c1917] leading-snug line-clamp-2">
                            {tpl.title}
                          </p>
                          <p className="font-mono text-sm font-bold text-[#c84312] mt-1 tabular-nums">
                            {formatIDR(tpl.price)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(tpl.id)}
                          className="w-10 h-10 border-2 border-[#1c1917] bg-[#f4efe4] text-[#1c1917] hover:bg-[#fee2e2] hover:text-[#b91c1c] flex items-center justify-center shrink-0"
                          aria-label={`Hapus ${tpl.title} dari keranjang`}
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>

                  {/* Promo Code */}
                  <form
                    onSubmit={handleApplyPromo}
                    className="retro-card-sm p-4 space-y-2.5"
                  >
                    <label
                      htmlFor="promo-code-input"
                      className="block text-xs font-mono font-bold uppercase text-[#57534e]"
                    >
                      Kode Promo (RETRO15 / FEBYAN20)
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="promo-code-input"
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="Masukkan kode promo"
                        className="min-w-0 flex-1 min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm font-mono uppercase"
                      />
                      <button
                        type="submit"
                        className="retro-btn-secondary shrink-0 px-4 min-h-[44px] text-sm font-bold"
                      >
                        Pakai
                      </button>
                    </div>
                    {summary.promoApplied && (
                      <p className="text-xs font-semibold text-[#0f6e68]">
                        Kode {summary.promoApplied} aktif! Hemat{' '}
                        {formatIDR(summary.discount)}.
                      </p>
                    )}
                    {summary.promoError && (
                      <p className="text-xs font-semibold text-[#b91c1c]">
                        {summary.promoError}
                      </p>
                    )}
                  </form>

                  {/* Summary */}
                  <div className="retro-card-sm p-4 space-y-2 text-sm">
                    <div className="flex justify-between text-[#44403c]">
                      <span>Subtotal</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatIDR(summary.subtotal)}
                      </span>
                    </div>
                    {summary.discount > 0 && (
                      <div className="flex justify-between text-[#0f6e68] font-semibold">
                        <span>Diskon ({summary.promoApplied})</span>
                        <span className="font-mono tabular-nums">
                          -{formatIDR(summary.discount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t-2 border-[#1c1917]/15 text-base font-extrabold text-[#1c1917]">
                      <span>Total Bayar</span>
                      <span className="font-mono text-[#c84312] tabular-nums">
                        {formatIDR(summary.total)}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {/* STEP 2: CHECKOUT FORM */}
          {step === 'checkout' && (
            <>
              {!currentUser ? (
                <div className="retro-card p-6 text-center space-y-4">
                  <LogIn className="w-10 h-10 mx-auto text-[#c84312]" aria-hidden="true" />
                  <div className="space-y-1.5">
                    <h3 className="font-display text-xl font-extrabold text-[#1c1917]">
                      Masuk Akun untuk Melanjutkan
                    </h3>
                    <p className="text-sm text-[#44403c] leading-relaxed">
                      Agar pesanan QRIS dan akses <strong>Template Saya</strong>{' '}
                      tersimpan permanen di akun Anda, silakan masuk dengan Google
                      atau email terlebih dahulu.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="w-full retro-btn-primary min-h-[48px] px-4 py-3 text-sm font-bold"
                  >
                    Masuk / Daftar Sekarang
                  </button>
                </div>
              ) : (
                <form
                  id="qris-checkout-form"
                  onSubmit={handleGenerateQris}
                  className="space-y-4"
                  noValidate
                >
                  <div className="retro-card-sm p-4 space-y-1.5">
                    <p className="font-mono text-xs font-bold uppercase text-[#0f6e68]">
                      RINGKASAN PESANAN ({resolvedItems.length} TEMPLATE)
                    </p>
                    <ul className="text-sm text-[#1c1917] space-y-1">
                      {resolvedItems.map((tpl) => (
                        <li key={tpl.id} className="flex justify-between gap-2">
                          <span className="truncate">{tpl.title}</span>
                          <span className="font-mono font-bold shrink-0 tabular-nums">
                            {formatIDR(tpl.price)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex justify-between pt-2 border-t border-[#1c1917]/20 font-bold text-[#1c1917]">
                      <span>Total QRIS</span>
                      <span className="font-mono text-[#c84312] tabular-nums">
                        {formatIDR(summary.total)}
                      </span>
                    </div>
                  </div>

                  <div className="retro-card-sm p-4 space-y-4">
                    <div>
                      <label
                        htmlFor="checkout-name"
                        className="block text-sm font-bold text-[#1c1917] mb-1.5"
                      >
                        Nama Lengkap
                      </label>
                      <input
                        id="checkout-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Contoh: Raka Pratama"
                        className="w-full min-h-[46px] px-3.5 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
                      />
                      {formErrors.name && (
                        <p className="text-xs font-semibold text-[#b91c1c] mt-1">
                          {formErrors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-email"
                        className="block text-sm font-bold text-[#1c1917] mb-1.5"
                      >
                        Email Penerima Akses
                      </label>
                      <input
                        id="checkout-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@email.com"
                        className="w-full min-h-[46px] px-3.5 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
                      />
                      {formErrors.email && (
                        <p className="text-xs font-semibold text-[#b91c1c] mt-1">
                          {formErrors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-wa"
                        className="block text-sm font-bold text-[#1c1917] mb-1.5"
                      >
                        Nomor WhatsApp
                      </label>
                      <input
                        id="checkout-wa"
                        type="tel"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="081234567890"
                        className="w-full min-h-[46px] px-3.5 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm font-mono"
                      />
                      {formErrors.whatsapp && (
                        <p className="text-xs font-semibold text-[#b91c1c] mt-1">
                          {formErrors.whatsapp}
                        </p>
                      )}
                    </div>
                  </div>

                  {submitError && (
                    <div className="p-3.5 bg-[#fee2e2] border-2 border-[#b91c1c] text-xs font-semibold text-[#b91c1c] leading-relaxed">
                      {submitError}
                    </div>
                  )}
                </form>
              )}
            </>
          )}

          {/* STEP 3: LIVE QRIS / REAL PENDING ORDER */}
          {step === 'qris' && liveQris && activeOrder && (
            <div className="space-y-4">
              <div className="bg-[#1c1917] text-[#fffdf8] px-4 py-3 border-2 border-[#1c1917] flex items-center justify-between gap-2">
                <div className="font-mono text-xs">
                  <span className="text-[#e8b931] font-bold">
                    {activeOrder.orderCode}
                  </span>{' '}
                  · Menunggu Pembayaran
                </div>
                <div className="font-mono text-xs font-bold flex items-center gap-1.5 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#e8b931]" aria-hidden="true" />
                  <span>{formatTimecode(countdownSec)}</span>
                </div>
              </div>

              {liveQris.mode === 'midtrans' || liveQris.mode === 'static-qris' ? (
                <QrisSvg
                  qrString={liveQris.qrString}
                  qrImageUrl={liveQris.qrImageUrl}
                  orderCode={activeOrder.orderCode}
                  amount={activeOrder.totalAmount}
                  merchantLabel="FEBYANDEV STUDIO"
                  modeLabel={
                    liveQris.mode === 'midtrans'
                      ? liveQris.isProduction
                        ? 'QRIS RESMI · MIDTRANS LIVE'
                        : 'QRIS · MIDTRANS SANDBOX'
                      : 'QRIS DINAMIS MERCHANT'
                  }
                />
              ) : (
                <div className="retro-card p-5 space-y-3 bg-[#fffdf8]">
                  <div className="flex items-start gap-2.5 text-[#b45309]">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="font-display text-base font-extrabold text-[#1c1917]">
                        Pesanan Tersimpan · Menunggu Konfirmasi Admin
                      </p>
                      <p className="text-xs text-[#44403c] leading-relaxed">
                        {liveQris.message}
                      </p>
                    </div>
                  </div>
                  <div className="bg-[#f4efe4] border-2 border-[#1c1917] p-3 space-y-1 text-xs font-mono">
                    <div className="flex justify-between">
                      <span className="text-[#57534e]">Kode Pesanan</span>
                      <span className="font-bold text-[#1c1917]">
                        {activeOrder.orderCode}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#57534e]">Total Tagihan</span>
                      <span className="font-bold text-[#c84312] tabular-nums">
                        {formatIDR(activeOrder.totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="retro-card-sm p-4 space-y-2.5 text-sm text-[#44403c]">
                <p className="font-bold text-[#1c1917]">
                  {liveQris.mode === 'midtrans'
                    ? 'Pembayaran QRIS Otomatis (Midtrans):'
                    : 'Langkah Verifikasi Pembayaran:'}
                </p>
                {liveQris.mode === 'midtrans' ? (
                  <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm">
                    <li>
                      Scan kode QRIS di atas lewat GoPay, OVO, DANA, ShopeePay,
                      atau Mobile Banking.
                    </li>
                    <li>
                      Sistem mengecek status settlement Midtrans otomatis setiap 5
                      detik.
                    </li>
                    <li>
                      Begitu lunas, template langsung terbuka otomatis di menu{' '}
                      <strong>Template Saya</strong>.
                    </li>
                  </ol>
                ) : (
                  <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm">
                    <li>
                      Pesanan Anda sudah tercatat resmi di database Firebase dengan
                      kode <strong className="font-mono">{activeOrder.orderCode}</strong>.
                    </li>
                    <li>
                      Setelah pembayaran selesai, Admin akan menandai pesanan{' '}
                      <strong>Lunas</strong> di Panel Admin, dan layar ini akan
                      otomatis memperbarui statusnya.
                    </li>
                  </ol>
                )}

                <button
                  type="button"
                  onClick={handleCopyReference}
                  className="text-xs font-mono font-bold text-[#0f6e68] hover:underline flex items-center gap-1.5 pt-1"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {copiedPayload
                      ? 'Referensi tersalin!'
                      : `Salin Referensi: ${liveQris.reference}`}
                  </span>
                </button>
              </div>

              {statusMessage && (
                <p className="text-xs font-semibold text-[#1c1917] bg-[#e8b931]/25 border-2 border-[#1c1917] p-3">
                  {statusMessage}
                </p>
              )}
            </div>
          )}

          {/* STEP 4: VERIFIED PAID RECEIPT */}
          {step === 'success' && activeOrder && (
            <div className="space-y-5" data-testid="qris-paid-receipt">
              <div className="retro-card p-6 text-center space-y-3 bg-[#fffdf8]">
                <CheckCircle2
                  className="w-12 h-12 mx-auto text-[#0f6e68]"
                  aria-hidden="true"
                />
                <p className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#0f6e68]">
                  STATUS PESANAN: LUNAS TERVERIFIKASI
                </p>
                <h3 className="font-display text-2xl font-extrabold text-[#1c1917]">
                  Template Siap Diedit di Web!
                </h3>
                <p className="text-sm text-[#44403c]">
                  Pembayaran untuk pesanan{' '}
                  <strong className="font-mono text-[#1c1917]">
                    {activeOrder.orderCode}
                  </strong>{' '}
                  sudah terkonfirmasi. Semua template langsung aktif di menu{' '}
                  <strong>Template Saya</strong>.
                </p>
              </div>

              <div className="retro-card-sm p-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#57534e]">Pembeli</span>
                  <span className="font-bold text-[#1c1917]">
                    {activeOrder.buyerName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#57534e]">Total Lunas</span>
                  <span className="font-mono font-extrabold text-[#0f6e68] tabular-nums">
                    {formatIDR(activeOrder.totalAmount)}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#1c1917]/15 space-y-1">
                  <p className="font-mono text-xs font-bold uppercase text-[#57534e]">
                    Template Terbuka:
                  </p>
                  {activeOrder.templateTitles.map((title) => (
                    <p key={title} className="font-semibold text-[#1c1917]">
                      • {title}
                    </p>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                {firstUnlockedTemplate && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenStudio(firstUnlockedTemplate);
                    }}
                    className="w-full retro-btn-primary min-h-[48px] px-4 py-3 text-sm font-bold flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>Langsung Edit di Studio Editor</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToMyTemplates();
                  }}
                  className="w-full retro-btn-teal min-h-[46px] px-4 py-2.5 text-sm font-bold flex items-center justify-center gap-2"
                >
                  <FolderHeart className="w-4 h-4" aria-hidden="true" />
                  <span>Buka Menu Template Saya</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer Actions */}
        {step === 'cart' && resolvedItems.length > 0 && (
          <div className="p-4 bg-[#fffdf8] border-t-2 border-[#1c1917]">
            <button
              type="button"
              onClick={() => setStep('checkout')}
              className="w-full retro-btn-primary min-h-[48px] px-5 py-3 text-base font-bold flex items-center justify-center gap-2"
            >
              <QrCode className="w-5 h-5" aria-hidden="true" />
              <span>Checkout QRIS · {formatIDR(summary.total)}</span>
            </button>
          </div>
        )}

        {step === 'checkout' && currentUser && (
          <div className="p-4 bg-[#fffdf8] border-t-2 border-[#1c1917]">
            <button
              type="submit"
              form="qris-checkout-form"
              disabled={isCreating}
              className="w-full retro-btn-primary min-h-[48px] px-5 py-3 text-base font-bold flex items-center justify-center gap-2"
            >
              <QrCode className="w-5 h-5" aria-hidden="true" />
              <span>
                {isCreating ? 'Membuat Tagihan QRIS...' : 'Buat Tagihan QRIS'}
              </span>
            </button>
          </div>
        )}

        {step === 'qris' && activeOrder && (
          <div className="p-4 bg-[#fffdf8] border-t-2 border-[#1c1917]">
            <button
              type="button"
              disabled={isCheckingStatus}
              onClick={() => checkPaymentStatus(true)}
              className="w-full retro-btn-teal min-h-[48px] px-5 py-3 text-sm sm:text-base font-bold flex items-center justify-center gap-2"
            >
              <RefreshCw
                className={`w-4 h-4 ${isCheckingStatus ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {isCheckingStatus
                  ? 'Mengecek Status Pembayaran...'
                  : 'Cek Status Pembayaran'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
