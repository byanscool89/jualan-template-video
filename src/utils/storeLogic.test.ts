import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartSummary,
  filterAndSortTemplates,
  formatIDR,
  getBeatAndLyricState,
  getOwnedTemplateIds,
  validateAuthForm,
  validateCheckoutForm,
  validateNewTemplateForm,
} from './storeLogic';
import { getAppleUiSceneIndex } from './appleUiRenderer';
import { buildQrisPayload, crc16Ccitt } from './qris';
import {
  convertStaticQrisToDynamic,
  isValidOrderCode,
  mapMidtransStatus,
} from './qrisDynamic';
import { INITIAL_TEMPLATES } from '../data/templates';
import type { OrderRecord, UserAccount, VideoTemplate } from '../types/store';

function makeFixtureTemplates(): VideoTemplate[] {
  const base = INITIAL_TEMPLATES[0];
  return [
    {
      ...base,
      id: 'tpl-cheap',
      price: 15000,
      salesCount: 80,
      createdAtMs: 1000,
    },
    {
      ...base,
      id: 'tpl-popular',
      price: 29000,
      salesCount: 500,
      createdAtMs: 2000,
    },
    {
      ...base,
      id: 'tpl-newest-pricy',
      price: 49000,
      salesCount: 120,
      createdAtMs: 3000,
    },
  ];
}

test('INITIAL_TEMPLATES contains only the single 32s 4:3 30fps Apple UI Aesthetic template', () => {
  assert.equal(INITIAL_TEMPLATES.length, 1);
  const tpl = INITIAL_TEMPLATES[0];
  assert.equal(tpl.id, 'apple-ui-love-you-indah');
  assert.equal(tpl.aspectRatio, '4:3');
  assert.equal(tpl.durationSec, 32);
  assert.equal(tpl.fps, 30);
  assert.equal(tpl.effectPreset, 'apple-ui-aesthetic');
  assert.equal(tpl.defaultPhotoStyle, 'clean-original');
  assert.equal(tpl.defaultSceneTexts?.scene1Title, 'love you indah');
  assert.equal(tpl.defaultSceneTexts?.username, '@febyan.puther');
});

test('getAppleUiSceneIndex maps all 7 scene intervals across 0-32s accurately', () => {
  assert.equal(getAppleUiSceneIndex(0), 1);
  assert.equal(getAppleUiSceneIndex(5.9), 1);
  assert.equal(getAppleUiSceneIndex(6.0), 2);
  assert.equal(getAppleUiSceneIndex(9.9), 2);
  assert.equal(getAppleUiSceneIndex(10.0), 3);
  assert.equal(getAppleUiSceneIndex(13.9), 3);
  assert.equal(getAppleUiSceneIndex(14.0), 4);
  assert.equal(getAppleUiSceneIndex(17.9), 4);
  assert.equal(getAppleUiSceneIndex(18.0), 5);
  assert.equal(getAppleUiSceneIndex(21.9), 5);
  assert.equal(getAppleUiSceneIndex(22.0), 6);
  assert.equal(getAppleUiSceneIndex(27.9), 6);
  assert.equal(getAppleUiSceneIndex(28.0), 7);
  assert.equal(getAppleUiSceneIndex(31.9), 7);
  assert.equal(getAppleUiSceneIndex(32.0), 1);
});

test('formatIDR formats Indonesian Rupiah cleanly without decimals', () => {
  const formatted = formatIDR(29000);
  assert.match(formatted, /Rp\s?29\.000/);
});

test('filterAndSortTemplates supports all 5 required sort orders', () => {
  const fixtures = makeFixtureTemplates();

  const newest = filterAndSortTemplates(fixtures, {
    category: 'Semua',
    search: '',
    sort: 'newest',
  });
  assert.equal(newest[0].id, 'tpl-newest-pricy');

  const oldest = filterAndSortTemplates(fixtures, {
    category: 'Semua',
    search: '',
    sort: 'oldest',
  });
  assert.equal(oldest[0].id, 'tpl-cheap');

  const popular = filterAndSortTemplates(fixtures, {
    category: 'Semua',
    search: '',
    sort: 'popular',
  });
  assert.equal(popular[0].id, 'tpl-popular');

  const cheapest = filterAndSortTemplates(fixtures, {
    category: 'Semua',
    search: '',
    sort: 'price-asc',
  });
  assert.equal(cheapest[0].price, 15000);

  const priciest = filterAndSortTemplates(fixtures, {
    category: 'Semua',
    search: '',
    sort: 'price-desc',
  });
  assert.equal(priciest[0].price, 49000);
});

test('calculateCartSummary computes subtotal and promo codes accurately', () => {
  const items = [{ templateId: 'apple-ui-love-you-indah' }];
  const base = calculateCartSummary(items, INITIAL_TEMPLATES, '');
  assert.equal(base.subtotal, 29000);
  assert.equal(base.total, 29000);

  const withPromo = calculateCartSummary(items, INITIAL_TEMPLATES, 'retro15');
  assert.equal(withPromo.promoApplied, 'RETRO15');
  assert.equal(withPromo.discount, 4350);
  assert.equal(withPromo.total, 24650);
});

test('convertStaticQrisToDynamic embeds exact amount and valid CRC16-CCITT', () => {
  const sampleStatic =
    '00020101021126580014ID.CO.QRIS.WWW0115ID10250988743210303UMI5204581553033605802ID5916FEBYANDEV STUDIO6007JAKARTA6304ABCD';
  const result = convertStaticQrisToDynamic(sampleStatic, 29000);
  assert.ok(result.payload.includes('010212'));
  assert.ok(result.payload.includes('540529000'));
  const body = result.payload.slice(0, -4);
  assert.equal(result.payload.slice(-4), crc16Ccitt(body));

  const built = buildQrisPayload({ orderCode: 'FBY-123456', amount: 29000 });
  assert.equal(built.slice(-4), crc16Ccitt(built.slice(0, -4)));
});

test('Midtrans status mapper and orderCode validator reject malformed input', () => {
  assert.equal(mapMidtransStatus('settlement'), 'paid');
  assert.equal(mapMidtransStatus('capture'), 'paid');
  assert.equal(mapMidtransStatus('pending'), 'pending');
  assert.equal(mapMidtransStatus('expire'), 'cancelled');
  assert.equal(mapMidtransStatus('deny'), 'cancelled');

  assert.equal(isValidOrderCode('FBY-123456'), true);
  assert.equal(isValidOrderCode('../admin'), false);
  assert.equal(isValidOrderCode('bad code!'), false);
});

test('getOwnedTemplateIds grants all access to admin and paid-only templates to regular buyers', () => {
  const admin: UserAccount = {
    uid: 'uid-admin',
    displayName: 'Admin',
    email: 'febyanputrah14@gmail.com',
    role: 'admin',
    authSource: 'firebase',
  };
  const buyer: UserAccount = {
    uid: 'uid-buyer',
    displayName: 'Buyer',
    email: 'buyer@example.com',
    role: 'user',
    authSource: 'firebase',
  };
  const sampleOrders: OrderRecord[] = [
    {
      id: 'ord-1',
      orderCode: 'FBY-100001',
      buyerUid: 'uid-buyer',
      buyerName: 'Buyer',
      buyerEmail: 'buyer@example.com',
      buyerWhatsapp: '081234567890',
      templateIds: ['apple-ui-love-you-indah'],
      templateTitles: ['Apple UI Aesthetic — Love You Indah'],
      totalAmount: 29000,
      qrisReference: 'MID-1',
      qrisPayload: '',
      status: 'paid',
      createdAtMs: 1,
    },
    {
      id: 'ord-2',
      orderCode: 'FBY-100002',
      buyerUid: 'uid-buyer',
      buyerName: 'Buyer',
      buyerEmail: 'buyer@example.com',
      buyerWhatsapp: '081234567890',
      templateIds: ['unpaid-template'],
      templateTitles: ['Unpaid Template'],
      totalAmount: 19000,
      qrisReference: 'MID-2',
      qrisPayload: '',
      status: 'pending',
      createdAtMs: 2,
    },
  ];

  const adminOwned = getOwnedTemplateIds(admin, sampleOrders, INITIAL_TEMPLATES);
  assert.equal(adminOwned.length, INITIAL_TEMPLATES.length);

  const buyerOwned = getOwnedTemplateIds(buyer, sampleOrders, INITIAL_TEMPLATES);
  assert.deepEqual(buyerOwned, ['apple-ui-love-you-indah']);
});

test('validation helpers catch empty or invalid fields', () => {
  const checkoutErr = validateCheckoutForm({
    name: 'A',
    email: 'invalid',
    whatsapp: '123',
  });
  assert.ok(checkoutErr.name);
  assert.ok(checkoutErr.email);
  assert.ok(checkoutErr.whatsapp);

  const regErr = validateAuthForm('register', {
    name: 'A',
    email: 'not-email',
    password: '123',
  });
  assert.ok(regErr.name);
  assert.ok(regErr.email);
  assert.ok(regErr.password);

  const tplErr = validateNewTemplateForm({
    title: 'A',
    subtitle: 'Pendek',
    category: 'Ucapan & Kenangan',
    price: 50000,
    originalPrice: 20000,
    songTitle: '',
    artist: '',
    bpm: 40,
    durationSec: 2,
  });
  assert.ok(tplErr.title);
  assert.ok(tplErr.originalPrice);
});

test('getBeatAndLyricState synchronizes active scene cue and beat pulse cleanly', () => {
  const flagship = INITIAL_TEMPLATES[0];
  const frameAt1s = getBeatAndLyricState(
    1.0,
    flagship.bpm,
    flagship.defaultLyrics,
    flagship.samplePhotos.length,
    'sedang',
  );
  assert.equal(frameAt1s.activeLyric?.text, 'love you indah');
  assert.ok(frameAt1s.zoomScale >= 1.0);
});
