// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDOXflcgB-ZWwOfjSVVn-azZNJ9FvLCVgo",
  authDomain: "chat-message-app-61933.firebaseapp.com",
  projectId: "chat-message-app-61933",
  storageBucket: "chat-message-app-61933.firebasestorage.app",
  messagingSenderId: "379420847096",
  appId: "1:379420847096:web:44268bebc85cd2ec8e440d",
  measurementId: "G-R531Z2L27S"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);