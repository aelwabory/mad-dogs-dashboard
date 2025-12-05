// src/lib/firebase.ts
import { initializeApp, getApps, getApp } from "firebase/app"
import { getFirestore } from "firebase/firestore"

const firebaseConfig = {
    apiKey: "AIzaSyDvahr-71I6Gxnm-QusvnolH7X_99oWqk4",
    authDomain: "mad-dogs-73.firebaseapp.com",
    projectId: "mad-dogs-73",
    storageBucket: "mad-dogs-73.firebasestorage.app",
    messagingSenderId: "383967438908",
    appId: "1:383967438908:web:5de86125cbe4fe4600bb39",
    measurementId: "G-WCRL12D9VD"
  };

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp()

export const db = getFirestore(app)
