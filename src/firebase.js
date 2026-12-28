import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Substitua pelos dados do seu projeto em https://console.firebase.google.com/
const firebaseConfig = {
  apiKey: "AIzaSyAPAbw6hs9w3ZBC28McszRU4c9Gp0u5n7U",
  authDomain: "brasilplay-iptv.firebaseapp.com",
  projectId: "brasilplay-iptv",
  storageBucket: "brasilplay-iptv.firebasestorage.app",
  messagingSenderId: "1028003742369",
  appId: "G-HG4Y795NLC"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
