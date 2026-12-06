
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBkGyktuzjXfEJZCy4UUr5RFUh7aCjlW3o",
  authDomain: "fir-project-e684d.firebaseapp.com",
  projectId: "fir-project-e684d",
  storageBucket: "fir-project-e684d.firebasestorage.app",
  messagingSenderId: "974754914197",
  appId: "1:974754914197:web:840f352abf18dcffa3609c"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
