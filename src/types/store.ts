export type TemplateCategory =
  | 'Jedag Jedug'
  | 'Lirik Lagu'
  | 'Retro VHS'
  | 'Ucapan & Kenangan'
  | 'Promo Bisnis';

export type CategoryFilter = 'Semua' | TemplateCategory;

export type SortOption =
  | 'newest'
  | 'popular'
  | 'price-asc'
  | 'price-desc'
  | 'oldest';

export type EffectPreset =
  | 'apple-ui-aesthetic'
  | 'jedag-jedug'
  | 'retro-vhs'
  | 'polaroid-90s'
  | 'kinetic-cassette'
  | 'film-warm';

export type PhotoFilterStyle =
  | 'clean-original'
  | 'retro-blur'
  | 'film-90s'
  | 'polaroid-warm'
  | 'bw-classic'
  | 'vivid-jj';

export type JedagIntensity = 'santai' | 'sedang' | 'kencang';

export type AspectRatioOption = '4:3' | '9:16' | '16:9' | '1:1';

export type OrderStatus = 'pending' | 'paid' | 'cancelled';

export type UserRole = 'user' | 'admin';

export type AppView = 'store' | 'my-templates' | 'studio' | 'admin';

export interface LyricLine {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
  subtext?: string;
}

export interface AudioSegmentPreset {
  id: string;
  label: string;
  startSec: number;
  lyrics: LyricLine[];
}

export interface AppleUiSceneTexts {
  scene1Title: string;
  scene2Text: string;
  scene3Text: string;
  username: string;
  profileBio: string;
  polaroidCaption: string;
  scene6Text: string;
}

export interface VideoTemplate {
  id: string;
  title: string;
  subtitle: string;
  category: TemplateCategory;
  price: number;
  originalPrice: number;
  salesCount: number;
  createdAtMs: number;
  aspectRatio: AspectRatioOption;
  durationSec: number;
  fps: number;
  songTitle: string;
  artist: string;
  audioUrl: string;
  audioStartSec: number;
  bpm: number;
  effectPreset: EffectPreset;
  coverImage: string;
  samplePhotos: string[];
  defaultHeadline: string;
  defaultNames: string;
  defaultSceneCaption: string;
  defaultPhotoStyle: PhotoFilterStyle;
  defaultLyrics: LyricLine[];
  defaultSceneTexts?: AppleUiSceneTexts;
  audioPresets?: AudioSegmentPreset[];
  accentHex: string;
  isFlagship?: boolean;
  createdByUid?: string;
}

export interface CartItem {
  templateId: string;
}

export interface UserAccount {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  authSource: 'firebase' | 'local';
  password?: string;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  buyerUid: string;
  buyerName: string;
  buyerEmail: string;
  buyerWhatsapp: string;
  templateIds: string[];
  templateTitles: string[];
  totalAmount: number;
  qrisReference: string;
  qrisPayload: string;
  status: OrderStatus;
  createdAtMs: number;
  paidAtMs?: number;
  storageSource?: 'firebase' | 'local';
}

export interface StudioPhoto {
  id: string;
  name: string;
  url: string;
}

export interface StudioProjectState {
  templateId: string;
  headline: string;
  names: string;
  sceneCaption: string;
  sceneTexts: AppleUiSceneTexts;
  photoStyle: PhotoFilterStyle;
  jedagIntensity: JedagIntensity;
  showVhsStamp: boolean;
  showLyrics: boolean;
  aspectRatio: AspectRatioOption;
  photos: StudioPhoto[];
  lyrics: LyricLine[];
  songTitle: string;
  artist: string;
  audioUrl: string;
  audioStartSec: number;
  audioVolume: number;
  bpm: number;
  renderDurationSec: number;
  renderQuality: '1080p' | '720p';
}
