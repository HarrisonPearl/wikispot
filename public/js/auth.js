// Google sign-in and sign-out.
import {
  GoogleAuthProvider, getRedirectResult, onAuthStateChanged,
  signInWithPopup, signInWithRedirect, signOut,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { auth } from "./firebase.js";

// Calls back with the signed-in user, or null, now and whenever it changes.
export function onUserChanged(callback) {
  return onAuthStateChanged(auth, callback);
}

// Finishes a redirect sign-in if one is in progress (the user then arrives
// through onUserChanged).
export function finishRedirectSignIn() {
  getRedirectResult(auth).catch((error) => {
    console.error("sign in failed", error.code, error.message);
  });
}

// Sign in with a popup, falling back to a redirect only if the popup can't be
// opened.
export function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  signInWithPopup(auth, provider).catch((error) => {
    if (error.code === "auth/popup-blocked" ||
        error.code === "auth/operation-not-supported-in-this-environment") {
      signInWithRedirect(auth, provider);
    } else if (error.code !== "auth/popup-closed-by-user" &&
               error.code !== "auth/cancelled-popup-request") {
      console.error("sign in failed", error.code, error.message);
    }
  });
}

export function signOutUser() {
  return signOut(auth).catch((error) => {
    console.error("sign out failed", error);
  });
}
