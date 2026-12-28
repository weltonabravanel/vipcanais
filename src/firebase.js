import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, browserLocalPersistence, setPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Configuração do Firebase (aceita variáveis .env ou os valores diretos abaixo)
// IMPORTANTE: No Console do Firebase (Configurações do projeto > Seus apps > Web),
// substitua o campo appId pelo ID real do app Web (formato: 1:1028003742369:web:xxxxxxxx).
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAPAbw6hs9w3ZBC28McszRU4c9Gp0u5n7U",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "brasilplay-iptv.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "brasilplay-iptv",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "brasilplay-iptv.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1028003742369",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1028003742369:web:SEU_APP_ID_WEB",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-HG4Y795NLC"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Mantém o usuário logado mesmo após fechar/recarregar o navegador
setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn('Não foi possível definir persistência local do Firebase Auth:', err);
});

export default app;
