import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyACg6FNjb_2_gdQ-mV5XDtqQ5rOo4cbXJw',
  authDomain: 'wayfarer-a324e.firebaseapp.com',
  projectId: 'wayfarer-a324e',
  storageBucket: 'wayfarer-a324e.firebasestorage.app',
  messagingSenderId: '1032638466506',
  appId: '1:1032638466506:web:2f1e5d9e1b9b212170a733',
};

export const firebaseApp =
  getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

export const firebaseAuth = getAuth(firebaseApp);

let dbInstance: Firestore;
try {
  dbInstance = initializeFirestore(firebaseApp, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
} catch {
  dbInstance = getFirestore(firebaseApp);
}

export const firestore = dbInstance;

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle(): Promise<User | null> {
  try {
    const result = await signInWithPopup(firebaseAuth, googleProvider);
    return result.user;
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(firebaseAuth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function signOutAccount(): Promise<void> {
  await signOut(firebaseAuth);
}
