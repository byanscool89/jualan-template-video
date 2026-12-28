import type { VideoTemplate } from '../types/store';

export const SAL_PRIADI_AUDIO_URL =
  '/assets/aistudio/Foto_kita_blur_-_Sal_Priadi__Lirik_Lagu__7c1db5ff.mp3';

const IMG_HERO = '/src/assets/images/hero_cinema_showreel_1798272215243.jpg';
const IMG_OPENER = '/src/assets/images/tpl_cinematic_opener_1798272216537.jpg';
const IMG_PRODUCT = '/src/assets/images/tpl_product_commercial_1798272217905.jpg';
const IMG_REELS = '/src/assets/images/tpl_reels_fashion_1798272218104.jpg';
const IMG_SAAS = '/src/assets/images/tpl_saas_launch_1798272218119.jpg';
const IMG_DOCU = '/src/assets/images/tpl_documentary_lut_1798272219153.jpg';

export const INITIAL_TEMPLATES: VideoTemplate[] = [
  {
    id: 'apple-ui-love-you-indah',
    title: 'Apple UI Aesthetic — Love You Indah',
    subtitle:
      'Video fan-edit motion graphics 32 detik (4:3 · 768×576 · 30fps) melewati 7 antarmuka Apple UI: Desktop AirDrop, Music Library, Burgundy Frosted Player, Social Profile @febyan.puther, 3D Story Carousel, Polaroid Arc & Navy Search Outro. Hanya memakai foto & musik yang kamu upload tanpa mengubah wajah.',
    category: 'Ucapan & Kenangan',
    price: 29000,
    originalPrice: 59000,
    salesCount: 0,
    createdAtMs: Date.parse('2026-12-28T00:00:00Z'),
    aspectRatio: '4:3',
    durationSec: 32,
    fps: 30,
    songTitle: 'Foto Kita Blur',
    artist: 'Sal Priadi',
    audioUrl: SAL_PRIADI_AUDIO_URL,
    audioStartSec: 24.5,
    bpm: 112,
    effectPreset: 'apple-ui-aesthetic',
    coverImage: IMG_DOCU,
    samplePhotos: [
      IMG_DOCU,
      IMG_REELS,
      IMG_HERO,
      IMG_OPENER,
      IMG_PRODUCT,
      IMG_SAAS,
    ],
    defaultHeadline: 'love you indah',
    defaultNames: '@febyan.puther',
    defaultSceneCaption: 'always in my heart',
    defaultPhotoStyle: 'clean-original',
    defaultSceneTexts: {
      scene1Title: 'love you indah',
      scene2Text: 'every frame stays warm',
      scene3Text: 'still my favorite memory',
      username: '@febyan.puther',
      profileBio: 'collecting quiet afternoons & favorite moments ✦',
      polaroidCaption: 'our favorite day',
      scene6Text: 'always in my heart',
    },
    defaultLyrics: [
      { id: 'sc-1', startSec: 0, endSec: 6, text: 'love you indah', subtext: 'Scene 1 · Desktop & AirDrop' },
      { id: 'sc-2', startSec: 6, endSec: 10, text: 'every frame stays warm', subtext: 'Scene 2 · Music Library' },
      { id: 'sc-3', startSec: 10, endSec: 14, text: 'still my favorite memory', subtext: 'Scene 3 · Frosted Player' },
      { id: 'sc-4', startSec: 14, endSec: 18, text: '@febyan.puther', subtext: 'Scene 4 · Social Profile' },
      { id: 'sc-5', startSec: 18, endSec: 22, text: '3D Story Carousel', subtext: 'Scene 5 · Floating Stories' },
      { id: 'sc-6', startSec: 22, endSec: 28, text: 'always in my heart', subtext: 'Scene 6 · Polaroid Arc' },
      { id: 'sc-7', startSec: 28, endSec: 32, text: '@febyan.puther', subtext: 'Scene 7 · Navy Search Outro' },
    ],
    accentHex: '#631d2d',
    isFlagship: true,
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Pilih Template & Bayar QRIS',
    description:
      'Tonton video aslinya dulu di Katalog, lalu checkout cepat pakai QRIS. Status pesanan langsung lunas otomatis.',
  },
  {
    number: '02',
    title: 'Buka Menu Template Saya',
    description:
      'Tanpa download ZIP dan tanpa install aplikasi. Semua template yang kamu beli langsung siap di menu Template Saya.',
  },
  {
    number: '03',
    title: 'Upload Foto & Ubah Teks',
    description:
      'Pilih foto dari galeri HP atau laptop, atur style foto, nama, dan teks adegan langsung lewat Studio Editor di web.',
  },
  {
    number: '04',
    title: 'Klik Render & Simpan MP4',
    description:
      'Tunggu ~1–2 menit sampai selesai, lalu langsung putar & simpan video Full HD tanpa watermark ke galeri.',
  },
] as const;
