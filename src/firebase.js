import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyA3nvuhxB1z8Zgjr8NBHw-5zwcvcJMonXs",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "dailytrack-95b7b.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "dailytrack-95b7b",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "dailytrack-95b7b.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "644930657787",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:644930657787:web:1d0ee5f9ffd7cf06717f5e",
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId
);

let auth = null;
if (isFirebaseConfigured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
}

export { auth };
