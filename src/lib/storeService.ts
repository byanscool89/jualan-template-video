import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import type {
  OrderRecord,
  OrderStatus,
  UserAccount,
  UserRole,
  VideoTemplate,
} from '../types/store';
import { INITIAL_TEMPLATES } from '../data/templates';

function isVerifiedFirebaseSession(): boolean {
  return Boolean(auth.currentUser && auth.currentUser.emailVerified);
}

export async function syncFirebaseUserProfile(
  uid: string,
  displayName: string,
  email: string,
): Promise<UserAccount> {
  const isBootstrappedAdmin =
    email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
  const userRef = doc(db, 'users', uid);

  let resolvedRole: UserRole = isBootstrappedAdmin ? 'admin' : 'user';

  if (isVerifiedFirebaseSession()) {
    try {
      const existingSnap = await getDoc(userRef);
      if (existingSnap.exists()) {
        const data = existingSnap.data();
        if (data.role === 'admin' || isBootstrappedAdmin) {
          resolvedRole = 'admin';
        }
      } else {
        await setDoc(userRef, {
          uid,
          displayName: (displayName || email.split('@')[0] || 'Pengguna').slice(0, 80),
          email: email.slice(0, 120),
          role: resolvedRole,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }

  return {
    uid,
    displayName: displayName || email.split('@')[0] || 'Pengguna',
    email,
    role: resolvedRole,
    authSource: 'firebase',
  };
}

function mapDocToTemplate(id: string, d: Record<string, unknown>): VideoTemplate {
  const fallbackTemplate = INITIAL_TEMPLATES[0];
  const cover = String(d.coverImage || fallbackTemplate.coverImage);
  return {
    id: String(d.id || id),
    title: String(d.title || 'Template Video'),
    subtitle: String(d.subtitle || ''),
    category: (d.category as VideoTemplate['category']) || 'Jedag Jedug',
    price: Number(d.price || 0),
    originalPrice: Number(d.originalPrice || d.price || 0),
    salesCount: Number(d.salesCount || 0),
    createdAtMs: Number(d.createdAtMs || Date.now()),
    aspectRatio: (d.aspectRatio as VideoTemplate['aspectRatio']) || '9:16',
    durationSec: Number(d.durationSec || 20),
    fps: Number(d.fps || 60),
    songTitle: String(d.songTitle || 'Foto Kita Blur'),
    artist: String(d.artist || 'Sal Priadi'),
    audioUrl: String(d.audioUrl || fallbackTemplate.audioUrl),
    audioStartSec: Number(d.audioStartSec || 0),
    bpm: Number(d.bpm || 118),
    effectPreset: (d.effectPreset as VideoTemplate['effectPreset']) || 'jedag-jedug',
    coverImage: cover,
    samplePhotos: [cover, ...fallbackTemplate.samplePhotos.slice(0, 2)],
    defaultHeadline: String(d.title || 'TEMPLATE BARU').slice(0, 28).toUpperCase(),
    defaultNames: 'Nama Kamu',
    defaultSceneCaption: String(d.songTitle || 'febyandev studio'),
    defaultPhotoStyle: 'retro-blur',
    defaultLyrics: fallbackTemplate.defaultLyrics,
    accentHex: '#c84312',
    createdByUid: String(d.createdByUid || ''),
  };
}

function mapDocToOrder(id: string, d: Record<string, unknown>): OrderRecord {
  const createdTs = d.createdAt as { toMillis?: () => number } | undefined;
  const paidTs = d.paidAt as { toMillis?: () => number } | undefined;
  return {
    id,
    orderCode: String(d.orderCode || id),
    buyerUid: String(d.buyerUid || ''),
    buyerName: String(d.buyerName || ''),
    buyerEmail: String(d.buyerEmail || ''),
    buyerWhatsapp: String(d.buyerWhatsapp || ''),
    templateIds: Array.isArray(d.templateIds) ? d.templateIds.map(String) : [],
    templateTitles: Array.isArray(d.templateTitles)
      ? d.templateTitles.map(String)
      : [],
    totalAmount: Number(d.totalAmount || 0),
    qrisReference: String(d.qrisReference || ''),
    qrisPayload: '',
    status: (d.status as OrderStatus) || 'pending',
    createdAtMs: createdTs?.toMillis?.() || Date.now(),
    paidAtMs: paidTs?.toMillis?.(),
    storageSource: 'firebase',
  };
}

export async function fetchFirestoreTemplates(): Promise<VideoTemplate[]> {
  try {
    const q = query(collection(db, 'templates'), limit(50));
    const snap = await getDocs(q);
    const remote: VideoTemplate[] = [];
    snap.forEach((docSnap) => {
      remote.push(mapDocToTemplate(docSnap.id, docSnap.data()));
    });
    return remote;
  } catch (error) {
    console.warn('Skipping Firestore templates fetch:', error);
    return [];
  }
}

export async function createFirestoreTemplate(
  template: VideoTemplate,
): Promise<void> {
  if (!isVerifiedFirebaseSession() || !auth.currentUser) {
    throw new Error('Hanya akun Admin terverifikasi yang dapat menambah template.');
  }
  const path = `templates/${template.id}`;
  try {
    await setDoc(doc(db, 'templates', template.id), {
      id: template.id.slice(0, 128),
      title: template.title.slice(0, 120),
      subtitle: template.subtitle.slice(0, 240),
      category: template.category,
      price: Math.max(0, Math.round(template.price)),
      originalPrice: Math.max(Math.round(template.price), Math.round(template.originalPrice)),
      salesCount: Math.max(0, Math.round(template.salesCount)),
      createdAtMs: template.createdAtMs,
      aspectRatio: template.aspectRatio,
      durationSec: template.durationSec,
      fps: template.fps,
      songTitle: template.songTitle.slice(0, 120),
      artist: template.artist.slice(0, 100),
      audioUrl: template.audioUrl.slice(0, 500),
      audioStartSec: template.audioStartSec,
      bpm: template.bpm,
      effectPreset: template.effectPreset,
      coverImage: template.coverImage.slice(0, 500),
      createdByUid: auth.currentUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeFirestoreOrders(
  user: UserAccount,
  onOrders: (orders: OrderRecord[]) => void,
): Unsubscribe {
  const path = 'orders';
  const q =
    user.role === 'admin'
      ? query(collection(db, path), limit(50))
      : query(
          collection(db, path),
          where('buyerUid', '==', user.uid),
          limit(50),
        );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: OrderRecord[] = [];
      snapshot.forEach((docSnap) => {
        list.push(mapDocToOrder(docSnap.id, docSnap.data()));
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onOrders(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function createFirestoreOrder(order: OrderRecord): Promise<void> {
  if (!isVerifiedFirebaseSession() || !auth.currentUser) {
    throw new Error('Silakan masuk dengan akun Google atau email terverifikasi untuk membuat pesanan.');
  }
  const path = `orders/${order.id}`;
  try {
    await setDoc(doc(db, 'orders', order.id), {
      orderCode: order.orderCode.slice(0, 64),
      buyerUid: auth.currentUser.uid,
      buyerName: order.buyerName.slice(0, 80),
      buyerEmail: order.buyerEmail.slice(0, 120),
      buyerWhatsapp: order.buyerWhatsapp.slice(0, 24),
      templateIds: order.templateIds.slice(0, 20),
      templateTitles: order.templateTitles.slice(0, 20),
      totalAmount: Math.max(0, Math.round(order.totalAmount)),
      qrisReference: order.qrisReference.slice(0, 120),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFirestoreOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<void> {
  if (!isVerifiedFirebaseSession() || !auth.currentUser) {
    throw new Error('Sesi akun terverifikasi diperlukan untuk memperbarui status pesanan.');
  }
  const path = `orders/${orderId}`;
  try {
    const payload: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (status === 'paid') {
      payload.paidAt = serverTimestamp();
    }
    await updateDoc(doc(db, 'orders', orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
