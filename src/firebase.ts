import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseAppletConfig from '../firebase-applet-config.json';

const envConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const hasEnvOverride = Boolean(envConfig.apiKey && envConfig.projectId && envConfig.appId);

export const activeFirebaseConfig = hasEnvOverride
  ? {
      ...firebaseAppletConfig,
      ...envConfig,
      firestoreDatabaseId:
        import.meta.env.VITE_FIREBASE_DATABASE_ID || '(default)',
    }
  : firebaseAppletConfig;

export const isGoogleHostedStarterProject =
  Boolean(activeFirebaseConfig.projectId) &&
  activeFirebaseConfig.projectId.startsWith('gen-lang-client-');

export const OFFICIAL_APP_URL = (import.meta.env.VITE_OFFICIAL_APP_URL || '').replace(/\/+$/, '');

const defaultApp =
  getApps().find((a) => a.name === '[DEFAULT]') ?? initializeApp(activeFirebaseConfig);

export const db = getFirestore(defaultApp, activeFirebaseConfig.firestoreDatabaseId);
export const auth = getAuth(defaultApp);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function getSecondaryAuth() {
  const existing = getApps().find((a) => a.name === 'AdminProvisioner');
  const secondaryApp = existing ?? initializeApp(activeFirebaseConfig, 'AdminProvisioner');
  return getAuth(secondaryApp);
}

export const PRIMARY_ADMIN_EMAIL = 'heru@smanike-gresik.sch.id';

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
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Koneksi Firestore offline. Periksa konfigurasi Firebase.');
      return false;
    }
    // Permission or not-found still confirms server reachability
    return true;
  }
}
