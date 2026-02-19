import { initializeApp } from "firebase/app";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage";

// Your existing config (Keep your keys!)
const firebaseConfig = {
  apiKey: "AIzaSyB3FFigrVhUP5Bc67KP6v5JujPz7VSjHws",
  authDomain: "moneyaccumulator-8b10b.firebaseapp.com",
  projectId: "moneyaccumulator-8b10b",
  storageBucket: "moneyaccumulator-8b10b.firebasestorage.app",
  messagingSenderId: "145800251101",
  appId: "1:145800251101:web:5d1e2e2808c160ca513702",
};

// 1. Initialize App
const app = initializeApp(firebaseConfig);

// 2. Initialize Auth with Persistence (The Fix)
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage),
});

// 3. Initialize Firestore
export const db = getFirestore(app);
