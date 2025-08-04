// firebaseConfig.js
import firebase from "firebase/compat/app";
import "firebase/compat/auth";
import "firebase/compat/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAmZFIH_30PHGTT3vGvpIIbHrEO-reoaF8",
  authDomain: "firestoretestapp-cba0f.firebaseapp.com",
  projectId: "firestoretestapp-cba0f",
  storageBucket: "firestoretestapp-cba0f.firebasestorage.app",
  messagingSenderId: "743412330637",
  appId: "1:743412330637:web:adcf59c93015741715b2c4",
  measurementId: "G-WNF2ESYP1E",
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();

export { firebase, auth, db };
