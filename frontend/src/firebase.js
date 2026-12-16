import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getAnalytics, isSupported } from 'firebase/analytics';

// Firebase web config. These values identify the project and are safe to ship
// in the browser; access is controlled by Firebase Auth and the API's checks.
const firebaseConfig = {
  apiKey: 'AIzaSyCI3sZAOTOFl54R_gpTGkPyAPellD3l2Bo',
  authDomain: 'bajaj-flex.firebaseapp.com',
  projectId: 'bajaj-flex',
  storageBucket: 'bajaj-flex.firebasestorage.app',
  messagingSenderId: '187105585915',
  appId: '1:187105585915:web:7f3fdeb9990a01cf271e5e',
  measurementId: 'G-5CJLTSL7HC',
};

const app = initializeApp(firebaseConfig);

// Analytics only where the browser supports it (not in private modes / tests).
isSupported()
  .then((ok) => ok && getAnalytics(app))
  .catch(() => {});

export const auth = getAuth(app);
