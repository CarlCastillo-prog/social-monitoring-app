import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCGL09yOD2oZFQ8Lq4R4aWDsonwxhjRRS8",
  authDomain: "moodtinficator.firebaseapp.com",
  projectId: "moodtinficator",
  storageBucket: "moodtinficator.firebasestorage.app",
  messagingSenderId: "840882352720",
  appId: "1:840882352720:web:74f82236e61c54774b9755",
  measurementId: "G-DBR3S5SNBH"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
