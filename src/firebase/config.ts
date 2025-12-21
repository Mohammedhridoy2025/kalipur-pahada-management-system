
import { FirebaseOptions, initializeApp } from 'firebase/app';

// Your web app's Firebase configuration
const firebaseConfig: FirebaseOptions = {
  apiKey: "AIzaSyCKK76r_uuvL1KKqVg4njnN4H2PGykuCPY",
  authDomain: "light-team-464517-h3.firebaseapp.com",
  databaseURL: "https://light-team-464517-h3-default-rtdb.firebaseio.com",
  projectId: "light-team-464517-h3",
  storageBucket: "light-team-464517-h3.appspot.com",
  messagingSenderId: "611083288675",
  appId: "1:611083288675:web:9c439eb5dc99120854f856"
};


function initializeFirebase() {
  return initializeApp(firebaseConfig);
}

export { initializeFirebase };
