import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  type User,
  browserLocalPersistence,
  getAuth,
  getRedirectResult,
  setPersistence,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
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
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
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
