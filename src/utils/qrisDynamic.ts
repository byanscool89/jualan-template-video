import { crc16Ccitt } from './qris.ts';

export interface StaticToDynamicResult {
  payload: string;
  amount: number;
}

/**
 * Converts an official Indonesian Static QRIS string (EMVCo MPM) into a
 * Dynamic QRIS string with exact IDR transaction amount (Tag 54) and
 * recalculated CRC16-CCITT (Tag 63).
 */
export function convertStaticQrisToDynamic(
  staticPayload: string,
  amountIdr: number,
): StaticToDynamicResult {
  const cleaned = staticPayload.trim();
  const amount = Math.round(amountIdr);

  if (!cleaned || cleaned.length < 40 || !cleaned.startsWith('000201')) {
    throw new Error('Format QRIS statis tidak valid (harus diawali 000201).');
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 500000000) {
    throw new Error('Nominal transaksi QRIS tidak valid.');
  }

  // Strip existing CRC (last 4 chars after 6304) if present
  const crcTagIndex = cleaned.lastIndexOf('6304');
  const withoutCrc = crcTagIndex !== -1 ? cleaned.slice(0, crcTagIndex) : cleaned;

  // Switch Point of Initiation Method from static (010211) to dynamic (010212)
  let updated = withoutCrc.replace('010211', '010212');

  // Remove any pre-existing tag 54 before inserting exact nominal
  const amountStr = String(amount);
  const tag54 = `54${String(amountStr.length).padStart(2, '0')}${amountStr}`;

  const marker58 = '5802ID';
  const idx58 = updated.indexOf(marker58);
  if (idx58 === -1) {
    throw new Error('Format QRIS statis tidak memiliki kode negara 5802ID.');
  }

  const before58 = updated.slice(0, idx58);
  const from58 = updated.slice(idx58);
  const body = `${before58}${tag54}${from58}6304`;
  const crc = crc16Ccitt(body);

  return {
    payload: `${body}${crc}`,
    amount,
  };
}

export function isValidOrderCode(orderCode: string): boolean {
  return /^[A-Za-z0-9\-]{4,40}$/.test(orderCode);
}

export function mapMidtransStatus(
  transactionStatus: string,
): 'pending' | 'paid' | 'cancelled' {
  const normalized = transactionStatus.toLowerCase();
  if (normalized === 'settlement' || normalized === 'capture') {
    return 'paid';
  }
  if (
    normalized === 'cancel' ||
    normalized === 'deny' ||
    normalized === 'expire' ||
    normalized === 'failure'
  ) {
    return 'cancelled';
  }
  return 'pending';
}
