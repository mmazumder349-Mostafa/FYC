import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, EmailAuthProvider, PhoneAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';

const env = import.meta.env;
const appConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyC2oWQ0h_OdEo1e-x42M-DuP2PGdMy0DaU',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'fycfeni-98f8d.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'fycfeni-98f8d',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'fycfeni-98f8d.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '197328119691',
  appId: env.VITE_FIREBASE_APP_ID || '1:197328119691:web:4d870b792772dce10b318e',
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || 'G-70CJ27ES89',
};
export const firebaseConfigured = Boolean(appConfig.apiKey && appConfig.authDomain && appConfig.projectId && appConfig.appId);
export const firebaseApp: FirebaseApp | null = firebaseConfigured ? (getApps()[0] ?? initializeApp(appConfig)) : null;
export const auth = firebaseApp ? getAuth(firebaseApp) : null;
export const db = firebaseApp ? getFirestore(firebaseApp) : null;
export const storage = firebaseApp ? getStorage(firebaseApp) : null;
export const functions = firebaseApp ? getFunctions(firebaseApp, 'asia-south1') : null;
export { EmailAuthProvider, PhoneAuthProvider };
export const firebaseSetupMessage = firebaseConfigured ? '' : 'Firebase setup incomplete. Check the public Firebase web configuration.';
