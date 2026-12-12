import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, EmailAuthProvider, PhoneAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';

const env = import.meta.env;
const required = ['VITE_FIREBASE_API_KEY','VITE_FIREBASE_AUTH_DOMAIN','VITE_FIREBASE_PROJECT_ID','VITE_FIREBASE_APP_ID'] as const;
const missing = required.filter((key) => !env[key]);
export const firebaseConfigured = missing.length === 0;
const appConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'fycfeni-98f8d.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'fycfeni-98f8d',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'fycfeni-98f8d.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '197328119691',
  appId: env.VITE_FIREBASE_APP_ID,
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || 'G-70CJ27ES89',
};
export const firebaseApp: FirebaseApp | null = firebaseConfigured ? (getApps()[0] ?? initializeApp(appConfig)) : null;
export const auth = firebaseApp ? getAuth(firebaseApp) : null;
export const db = firebaseApp ? getFirestore(firebaseApp) : null;
export const storage = firebaseApp ? getStorage(firebaseApp) : null;
export const functions = firebaseApp ? getFunctions(firebaseApp, 'asia-south1') : null;
export { EmailAuthProvider, PhoneAuthProvider };
export const firebaseSetupMessage = firebaseConfigured ? '' : `Firebase setup incomplete. Add: ${missing.join(', ')}`;
