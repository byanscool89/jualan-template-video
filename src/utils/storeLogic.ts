import type {
  CartItem,
  CategoryFilter,
  JedagIntensity,
  LyricLine,
  OrderRecord,
  SortOption,
  TemplateCategory,
  UserAccount,
  VideoTemplate,
} from '../types/store';

export interface FilterQuery {
  category: CategoryFilter;
  search: string;
  sort: SortOption;
}

export interface CartSummary {
  subtotal: number;
  discount: number;
  total: number;
  promoApplied: string | null;
  promoError: string | null;
}

export interface CheckoutFormValues {
  name: string;
  email: string;
  whatsapp: string;
}

export interface NewTemplateInput {
  title: string;
  subtitle: string;
  category: TemplateCategory;
  price: number;
  originalPrice: number;
  songTitle: string;
  artist: string;
  bpm: number;
  durationSec: number;
}

export interface BeatLyricFrameState {
  beatProgress: number;
  beatPulse: number;
  zoomScale: number;
  shakeX: number;
  shakeY: number;
  flashAlpha: number;
  rgbSplitPx: number;
  photoIndex: number;
  nextPhotoIndex: number;
  photoTransition: number;
  activeLyric: LyricLine | null;
}

const PROMO_CODES: Record<string, number> = {
  RETRO15: 0.15,
  FEBYAN20: 0.2,
  JJHEMAT: 0.1,
};

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.round(amount)));
}

export function formatTimecode(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function filterAndSortTemplates(
  templates: VideoTemplate[],
  query: FilterQuery,
): VideoTemplate[] {
  const normalizedSearch = query.search.trim().toLowerCase();

  const filtered = templates.filter((item) => {
    const matchesCategory =
      query.category === 'Semua' || item.category === query.category;
    if (!matchesCategory) return false;
    if (!normalizedSearch) return true;
    const haystack = [
      item.title,
      item.subtitle,
      item.category,
      item.songTitle,
      item.artist,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedSearch);
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (query.sort) {
      case 'newest':
        return b.createdAtMs - a.createdAtMs;
      case 'oldest':
        return a.createdAtMs - b.createdAtMs;
      case 'popular':
        return b.salesCount - a.salesCount || b.createdAtMs - a.createdAtMs;
      case 'price-asc':
        return a.price - b.price || b.salesCount - a.salesCount;
      case 'price-desc':
        return b.price - a.price || b.salesCount - a.salesCount;
      default:
        return b.createdAtMs - a.createdAtMs;
    }
  });

  return sorted;
}

export function calculateCartSummary(
  items: CartItem[],
  templates: VideoTemplate[],
  promoCodeInput: string,
): CartSummary {
  const byId = new Map(templates.map((t) => [t.id, t]));
  const subtotal = items.reduce((sum, item) => {
    const tpl = byId.get(item.templateId);
    return sum + (tpl ? tpl.price : 0);
  }, 0);

  const normalized = promoCodeInput.trim().toUpperCase();
  if (!normalized) {
    return {
      subtotal,
      discount: 0,
      total: subtotal,
      promoApplied: null,
      promoError: null,
    };
  }

  const rate = PROMO_CODES[normalized];
  if (!rate) {
    return {
      subtotal,
      discount: 0,
      total: subtotal,
      promoApplied: null,
      promoError: 'Kode promo tidak ditemukan. Coba RETRO15 atau FEBYAN20.',
    };
  }

  const discount = Math.round(subtotal * rate);
  return {
    subtotal,
    discount,
    total: Math.max(0, subtotal - discount),
    promoApplied: normalized,
    promoError: null,
  };
}

export function validateCheckoutForm(
  values: CheckoutFormValues,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (values.name.trim().length < 2) {
    errors.name = 'Nama lengkap minimal 2 karakter.';
  }
  const email = values.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Masukkan alamat email yang valid.';
  }
  const digits = values.whatsapp.replace(/[^0-9]/g, '');
  if (digits.length < 9 || digits.length > 15) {
    errors.whatsapp = 'Nomor WhatsApp harus 9–15 digit angka.';
  }
  return errors;
}

export function validateAuthForm(
  mode: 'login' | 'register',
  values: { name: string; email: string; password: string },
  existingEmails: string[] = [],
): Record<string, string> {
  const errors: Record<string, string> = {};
  const email = values.email.trim().toLowerCase();

  if (mode === 'register' && values.name.trim().length < 2) {
    errors.name = 'Nama tampilan minimal 2 karakter.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Format email tidak valid.';
  }
  if (values.password.length < 6) {
    errors.password = 'Kata sandi minimal 6 karakter.';
  }
  if (
    mode === 'register' &&
    !errors.email &&
    existingEmails.some((e) => e.toLowerCase() === email)
  ) {
    errors.email = 'Email sudah terdaftar. Silakan masuk.';
  }
  return errors;
}

export function validateNewTemplateForm(
  input: NewTemplateInput,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.title.trim().length < 3 || input.title.trim().length > 120) {
    errors.title = 'Judul template harus 3–120 karakter.';
  }
  if (input.subtitle.trim().length < 6 || input.subtitle.trim().length > 240) {
    errors.subtitle = 'Deskripsi singkat harus 6–240 karakter.';
  }
  if (!Number.isFinite(input.price) || input.price < 0 || input.price > 50000000) {
    errors.price = 'Harga tidak valid (Rp0 – Rp50.000.000).';
  }
  if (
    !Number.isFinite(input.originalPrice) ||
    input.originalPrice < input.price
  ) {
    errors.originalPrice = 'Harga coret harus sama atau lebih besar dari harga jual.';
  }
  if (input.songTitle.trim().length < 1) {
    errors.songTitle = 'Judul lagu wajib diisi.';
  }
  if (input.artist.trim().length < 1) {
    errors.artist = 'Nama penyanyi/musisi wajib diisi.';
  }
  if (!Number.isFinite(input.bpm) || input.bpm < 60 || input.bpm > 220) {
    errors.bpm = 'BPM harus antara 60 sampai 220.';
  }
  if (
    !Number.isFinite(input.durationSec) ||
    input.durationSec < 5 ||
    input.durationSec > 180
  ) {
    errors.durationSec = 'Durasi harus antara 5 sampai 180 detik.';
  }
  return errors;
}

export function getOwnedTemplateIds(
  user: UserAccount | null,
  orders: OrderRecord[],
  allTemplates: VideoTemplate[],
  guestUnlockedIds: string[] = [],
): string[] {
  if (user?.role === 'admin') {
    return allTemplates.map((t) => t.id);
  }

  const owned = new Set<string>(guestUnlockedIds);

  for (const order of orders) {
    if (order.status !== 'paid') continue;
    const matchesUser =
      user &&
      (order.buyerUid === user.uid ||
        order.buyerEmail.toLowerCase() === user.email.toLowerCase());
    if (matchesUser) {
      for (const id of order.templateIds) {
        owned.add(id);
      }
    }
  }

  return Array.from(owned);
}

export function generateOrderCode(timestampMs: number): string {
  const suffix = String(timestampMs % 1000000).padStart(6, '0');
  return `FBY-${suffix}`;
}

export function getBeatAndLyricState(
  elapsedSec: number,
  bpm: number,
  lyrics: LyricLine[],
  photoCount: number,
  intensity: JedagIntensity,
): BeatLyricFrameState {
  const safeBpm = Math.max(60, Math.min(220, bpm));
  const beatDuration = 60 / safeBpm;
  const totalBeats = Math.max(0, elapsedSec) / beatDuration;
  const beatIndex = Math.floor(totalBeats);
  const beatProgress = totalBeats - beatIndex;

  // Sharp Jedag Jedug attack + smooth exponential decay
  const beatPulse = Math.pow(1 - beatProgress, 3.2);

  const multiplier =
    intensity === 'kencang' ? 1.35 : intensity === 'santai' ? 0.55 : 1;

  const isHeavyBeat = beatIndex % 2 === 0;
  const zoomScale = 1.03 + beatPulse * (isHeavyBeat ? 0.14 : 0.08) * multiplier;

  const shakeAmp = beatPulse * (isHeavyBeat ? 14 : 7) * multiplier;
  const shakeX = Math.sin(elapsedSec * 48) * shakeAmp;
  const shakeY = Math.cos(elapsedSec * 39) * shakeAmp * 0.7;

  const flashAlpha =
    isHeavyBeat && beatProgress < 0.22
      ? (1 - beatProgress / 0.22) * 0.24 * multiplier
      : 0;

  const rgbSplitPx = beatPulse * 7 * multiplier;

  const safePhotoCount = Math.max(1, photoCount);
  const beatsPerPhoto = 4;
  const rawPhotoPos = totalBeats / beatsPerPhoto;
  const photoIndex = Math.floor(rawPhotoPos) % safePhotoCount;
  const nextPhotoIndex = (photoIndex + 1) % safePhotoCount;
  const photoFrac = rawPhotoPos - Math.floor(rawPhotoPos);
  const photoTransition = photoFrac > 0.85 ? (photoFrac - 0.85) / 0.15 : 0;

  let activeLyric: LyricLine | null = null;
  for (const line of lyrics) {
    if (elapsedSec >= line.startSec && elapsedSec < line.endSec) {
      activeLyric = line;
      break;
    }
  }

  return {
    beatProgress,
    beatPulse,
    zoomScale,
    shakeX,
    shakeY,
    flashAlpha,
    rgbSplitPx,
    photoIndex,
    nextPhotoIndex,
    photoTransition,
    activeLyric,
  };
}
