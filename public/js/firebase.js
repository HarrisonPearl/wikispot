// Firebase setup: the app, Authentication and the Realtime Database.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, connectAuthEmulator } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getDatabase, connectDatabaseEmulator } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js";

// Run the sign-in step on the site's own domain (Firebase Hosting serves
// /__/auth/ on every hosting domain). With the default firebaseapp.com
// authDomain, redirect sign-in fails in browsers that partition third-party
// storage ("missing initial state"). See README for the settings this needs.
const HOSTING_DOMAINS = ["wikispots.me", "wikispots-82167.web.app", "wikispots-82167.firebaseapp.com"];

const app = initializeApp({
  apiKey: "AIzaSyAc2CsILe1WAs7cWKTV-lKor9DYPyv2vTw",
  appId: "1:210641532040:web:643acae5df86f27a0d1b3d",
  authDomain: HOSTING_DOMAINS.includes(location.hostname) ? location.hostname : "wikispots-82167.firebaseapp.com",
  databaseURL: "https://wikispots-82167-default-rtdb.firebaseio.com",
  projectId: "wikispots-82167",
});

export const auth = getAuth(app);
export const db = getDatabase(app);

// Local development: use the Firebase emulators instead of the real project.
if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
  connectDatabaseEmulator(db, "127.0.0.1", 9000);
}
