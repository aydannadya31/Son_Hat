import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  type User,
  browserLocalPersistence,
  getAuth,
  getRedirectResult,
  setPersistence,
} from 'firebase/auth';
import {
  type Firestore,
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

function createResilientFirestore(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId,
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createResilientFirestore();
export const auth = getAuth(app);
auth.useDeviceLanguage();

// Persist Google sign-in across reloads on GitHub Pages & web deployments
void setPersistence(auth, browserLocalPersistence).catch(() => {
  // Fallback to default persistence if storage is restricted
});

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function resolveGoogleRedirectResult(): Promise<User | null> {
  const result = await getRedirectResult(auth);
  return result?.user ?? null;
}

export function formatFirebaseAuthError(error: unknown): string {
  const host =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'aydannadya31.github.io';
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : `https://${host}`;

  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error || '');

  if (code === 'auth/unauthorized-domain' || rawMessage.includes('unauthorized-domain')) {
    return `Bu alan adı (${host}) Firebase Yetkili Alan Adları listesinde değil. Firebase Console > Authentication > Settings > Authorized domains bölümüne "${host}" ekleyin.`;
  }
  if (
    code === 'auth/requests-from-referer-blocked' ||
    rawMessage.includes('requests-from-referer') ||
    code === 'auth/api-key-not-valid' ||
    code === 'auth/invalid-api-key'
  ) {
    return `Google Cloud API anahtarı kısıtlaması bu sayfayı engelliyor. Google Cloud Console > Credentials bölümünde HTTP yönlendiricilerine "${origin}/*" ekleyin.`;
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Firebase Console > Authentication > Sign-in method bölümünde Google ile giriş sağlayıcısı etkin değil.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Tarayıcı açılır pencereyi (popup) engelledi. Lütfen açılır pencerelere izin verin veya tekrar deneyin.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google giriş penceresi tamamlanmadan kapatıldı.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Google kimlik sunucusuna ulaşılamadı. İnternet bağlantınızı veya reklam/çerez engelleyiciyi kontrol edin.';
  }
  if (code === 'auth/web-storage-unsupported') {
    return 'Tarayıcı depolama/çerez erişimi kapalı. Üçüncü taraf çerezlerine izin verip tekrar deneyin.';
  }
  return rawMessage || 'Google ile giriş yapılamadı.';
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
}

export function isFirestoreOfflineError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '').toLowerCase()
      : '';
  const msg = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  return (
    code === 'unavailable' ||
    code === 'failed-precondition' ||
    msg.includes('client is offline') ||
    msg.includes('could not reach cloud firestore') ||
    msg.includes('unavailable') ||
    msg.includes('network error') ||
    msg.includes('failed to fetch')
  );
}

export function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): FirestoreErrorInfo {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo = logFirestoreError(error, operationType, path);
  throw new Error(JSON.stringify(errInfo));
}

export function formatFirestoreUserError(
  error: unknown,
  fallback = 'Bulut veritabanı işlemi tamamlanamadı.',
): string {
  const raw = error instanceof Error ? error.message : String(error || '');
  let inner = raw;
  if (raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: unknown };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        inner = parsed.error;
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  const lower = inner.toLowerCase();
  if (
    lower.includes('client is offline') ||
    lower.includes('could not reach cloud firestore') ||
    lower.includes('unavailable') ||
    lower.includes('network')
  ) {
    return 'Bulut sunucusuna şu an ulaşılamıyor. İnternet bağlantınızı kontrol edip tekrar deneyin.';
  }
  if (lower.includes('missing or insufficient permissions') || lower.includes('permission-denied')) {
    return 'Bulut erişim izni doğrulanamadı. Google hesabınızla tekrar giriş yapmayı deneyin.';
  }
  if (lower.includes('quota') || lower.includes('resource-exhausted')) {
    return 'Bulut sunucu kapasitesi geçici olarak dolu. Biraz sonra tekrar deneyin.';
  }
  if (inner.includes('auth/')) {
    return formatFirebaseAuthError(error);
  }
  if (!inner || inner.trim().startsWith('{')) {
    return fallback;
  }
  return inner;
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
