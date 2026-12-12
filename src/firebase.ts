import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, EmailAuthProvider, PhoneAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const env = import.meta.env;
const required = ['VITE_FIREBASE_API_KEY','VITE_FIREBASE_AUTH_DOMAIN','VITE_FIREBASE_PROJECT_ID','VITE_FIREBASE_APP_ID'] as const;
const missing = required.filter((key) => !env[key]);
export const firebaseConfigured = missing.length === 0;
const appConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'fycfeni.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'fycfeni',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'fycfeni.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};
export const firebaseApp: FirebaseApp | null = firebaseConfigured ? (getApps()[0] ?? initializeApp(appConfig)) : null;
export const auth = firebaseApp ? getAuth(firebaseApp) : null;
export const db = firebaseApp ? getFirestore(firebaseApp) : null;
export const storage = firebaseApp ? getStorage(firebaseApp) : null;
export { EmailAuthProvider, PhoneAuthProvider };
export const firebaseSetupMessage = firebaseConfigured ? '' : `Firebase setup incomplete. Add: ${missing.join(', ')}`;
