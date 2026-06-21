import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyAoBz-6AP2PYmWLPVK1qrGMLs2dHPZdKpI",
    authDomain: "lifegame-2ea49.firebaseapp.com",
    projectId: "lifegame-2ea49",
    storageBucket: "lifegame-2ea49.firebasestorage.app",
    messagingSenderId: "797215783220",
    appId: "1:797215783220:web:0cecfadcfadfe4e0820d61"
};

// Khởi tạo các dịch vụ
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

export { auth, db, googleProvider };
