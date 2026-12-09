// The user's collected spots, stored at users/<uid>/wikispots.
import { child, onValue, push, ref, remove } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js";
import { db } from "./firebase.js";

function spotsRef(uid) {
  return ref(db, `users/${uid}/wikispots`);
}

// Calls back with {key: {title, lat, lon}} now and on every change.
// Returns a function that stops listening.
export function watchSpots(uid, callback) {
  return onValue(spotsRef(uid), (snap) => callback(snap.val() || {}));
}

export function saveSpot(uid, spot) {
  return push(spotsRef(uid), spot);
}

export function deleteSpot(uid, key) {
  return remove(child(spotsRef(uid), key));
}
