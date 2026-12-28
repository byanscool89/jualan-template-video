export interface QrisPayloadInput {
  orderCode: string;
  amount: number;
  merchantName?: string;
  merchantCity?: string;
  nmid?: string;
}

export interface GeneratedQris {
  reference: string;
  nmid: string;
  merchantName: string;
  merchantCity: string;
  amount: number;
  payload: string;
  matrix: boolean[][];
}

function formatTlv(tag: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${tag}${len}${value}`;
}

export function crc16Ccitt(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i += 1) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function buildQrisPayload(input: QrisPayloadInput): string {
  const merchantName = (input.merchantName || 'FEBYANDEV STUDIO').slice(0, 25).toUpperCase();
  const merchantCity = (input.merchantCity || 'JAKARTA').slice(0, 15).toUpperCase();
  const nmid = input.nmid || 'ID1025098874321';
  const amountStr = String(Math.max(0, Math.round(input.amount)));
  const ref = input.orderCode.replace(/[^A-Za-z0-9]/g, '').slice(0, 25);

  const merchantAccount =
    formatTlv('00', 'ID.CO.QRIS.WWW') +
    formatTlv('01', nmid) +
    formatTlv('03', 'UMI');

  const additionalData = formatTlv('01', ref || 'FEBYANDEV');

  const body =
    formatTlv('00', '01') +
    formatTlv('01', '12') +
    formatTlv('26', merchantAccount) +
    formatTlv('52', '5815') +
    formatTlv('53', '360') +
    formatTlv('54', amountStr) +
    formatTlv('58', 'ID') +
    formatTlv('59', merchantName) +
    formatTlv('60', merchantCity) +
    formatTlv('62', additionalData) +
    '6304';

  return `${body}${crc16Ccitt(body)}`;
}

function setFinderPattern(matrix: boolean[][], reserved: boolean[][], row: number, col: number) {
  const size = matrix.length;
  for (let r = -1; r <= 7; r += 1) {
    for (let c = -1; c <= 7; c += 1) {
      const rr = row + r;
      const cc = col + c;
      if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
      reserved[rr][cc] = true;
      const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
      const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
      const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      matrix[rr][cc] = inOuter && (isBorder || isCenter);
    }
  }
}

function setAlignmentPattern(matrix: boolean[][], reserved: boolean[][], centerR: number, centerC: number) {
  for (let r = -2; r <= 2; r += 1) {
    for (let c = -2; c <= 2; c += 1) {
      const rr = centerR + r;
      const cc = centerC + c;
      reserved[rr][cc] = true;
      const dist = Math.max(Math.abs(r), Math.abs(c));
      matrix[rr][cc] = dist === 2 || dist === 0;
    }
  }
}

export function generateDeterministicQrMatrix(payload: string, size = 29): boolean[][] {
  const matrix: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  setFinderPattern(matrix, reserved, 0, 0);
  setFinderPattern(matrix, reserved, 0, size - 7);
  setFinderPattern(matrix, reserved, size - 7, 0);
  setAlignmentPattern(matrix, reserved, size - 7, size - 7);

  for (let i = 8; i < size - 8; i += 1) {
    reserved[6][i] = true;
    matrix[6][i] = i % 2 === 0;
    reserved[i][6] = true;
    matrix[i][6] = i % 2 === 0;
  }

  let seed = 2166136261;
  for (let i = 0; i < payload.length; i += 1) {
    seed ^= payload.charCodeAt(i);
    seed = Math.imul(seed, 16777619) >>> 0;
  }

  let bitIndex = 0;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (reserved[r][c]) continue;
      const charCode = payload.charCodeAt(bitIndex % Math.max(1, payload.length)) || 65;
      seed = (Math.imul(seed ^ (charCode + r * 31 + c * 17), 1664525) + 1013904223) >>> 0;
      const mask = (r + c) % 2 === 0 ? 1 : 0;
      matrix[r][c] = (((seed >>> 16) & 1) ^ mask) === 1;
      bitIndex += 1;
    }
  }

  return matrix;
}

export function generateQrisTransaction(input: QrisPayloadInput): GeneratedQris {
  const merchantName = (input.merchantName || 'FEBYANDEV STUDIO').toUpperCase();
  const merchantCity = (input.merchantCity || 'JAKARTA').toUpperCase();
  const nmid = input.nmid || 'ID1025098874321';
  const payload = buildQrisPayload({ ...input, merchantName, merchantCity, nmid });
  const checksum = payload.slice(-4);
  const reference = `QRIS-${input.orderCode}-${checksum}`;
  const matrix = generateDeterministicQrMatrix(payload, 29);

  return {
    reference,
    nmid,
    merchantName,
    merchantCity,
    amount: Math.max(0, Math.round(input.amount)),
    payload,
    matrix,
  };
}
