
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

import {
  getAuth,
  setPersistence,
  browserSessionPersistence,
  signInAnonymously
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);

export const authReady = (async () => {
  await setPersistence(auth, browserSessionPersistence);

  if (!auth.currentUser) {
    await signInAnonymously(auth);
  }

  return auth.currentUser;
})();