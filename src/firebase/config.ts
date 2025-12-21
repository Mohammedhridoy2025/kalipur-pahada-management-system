
import { FirebaseOptions, initializeApp } from 'firebase/app';

// TODO: Replace with your actual Firebase project configuration
const firebaseConfig: FirebaseOptions = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};


function initializeFirebase() {
  return initializeApp(firebaseConfig);
}

export { initializeFirebase };
