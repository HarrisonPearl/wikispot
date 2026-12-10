// Google sign-in and sign-out.
import {
  GoogleAuthProvider, createUserWithEmailAndPassword, getRedirectResult,
  onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup,
  signInWithRedirect, signOut, updateProfile,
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

// Username accounts. Firebase password sign-in needs an email address, so
// each username maps to an address on a domain we own that never receives
// mail: "Harrison" -> "harrison@users.wikispots.me". There is no password
// reset, as there is no real email to send a reset link to.
const USERNAME_EMAIL_DOMAIN = "users.wikispots.me";
export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;

function usernameToEmail(username) {
  return `${username.toLowerCase()}@${USERNAME_EMAIL_DOMAIN}`;
}

// The username for a username account, or null for other accounts.
export function usernameOf(user) {
  const suffix = "@" + USERNAME_EMAIL_DOMAIN;
  return user.email && user.email.endsWith(suffix) ? user.email.slice(0, -suffix.length) : null;
}

export function logInWithUsername(username, password) {
  return signInWithEmailAndPassword(auth, usernameToEmail(username), password);
}

// Creates the account and stores the username, as typed, as its display name.
export async function signUpWithUsername(username, password) {
  const { user } = await createUserWithEmailAndPassword(auth, usernameToEmail(username), password);
  await updateProfile(user, { displayName: username });
  return user;
}

// A message for the user for a failed username log in or sign up.
export function usernameErrorMessage(error) {
  switch (error.code) {
    case "auth/email-already-in-use":
      return "That username is taken.";
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Wrong username or password.";
    case "auth/weak-password":
      return "Password must be at least 6 characters.";
    case "auth/too-many-requests":
      return "Too many tries. Wait a bit and try again.";
    case "auth/network-request-failed":
      return "Can't connect. Check your connection and try again.";
    default:
      console.error("username sign in failed", error.code, error.message);
      return "Something went wrong. Please try again.";
  }
}

export function signOutUser() {
  return signOut(auth).catch((error) => {
    console.error("sign out failed", error);
  });
}
