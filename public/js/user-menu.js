// The Log In button and sign-in window, and the signed-in user's menu
// (greeting, Wikiscore, Log Out).
import { state } from "./state.js";
import { signInWithGoogle, signOutUser } from "./auth.js";
import { switchCardList } from "./cards.js";
import { fetchWikiValue } from "./wikipedia.js";

export function showLoggedOut() {
  if (document.querySelector(".login-btn")) {
    return;
  }
  const loginBtn = document.createElement("button");
  loginBtn.setAttribute("class", "button login-btn");
  loginBtn.addEventListener("click", openAuthWindow);
  loginBtn.innerHTML = "<div class='login-text'>Log In</div><div class='login-subtext'>Collect</div>";
  document.getElementById("body").insertBefore(loginBtn, document.querySelector(".title-card").nextSibling);
}

export function showLoggedIn(user) {
  document.querySelector(".login-btn")?.remove();
  document.getElementById("auth-win")?.remove();

  const userMenu = document.createElement("div");
  userMenu.setAttribute("class", "user-menu");
  document.getElementById("body").appendChild(userMenu);

  const greeting = document.createElement("div");
  greeting.setAttribute("class", "curr-user-sign");
  greeting.textContent = "Hi, " + (user.displayName || "").split(" ")[0];
  userMenu.appendChild(greeting);

  const scoreSign = document.createElement("div");
  scoreSign.setAttribute("class", "user-score-sign");
  scoreSign.textContent = "Your Wikiscore: 0";
  userMenu.appendChild(scoreSign);

  const logoutButton = document.createElement("button");
  logoutButton.setAttribute("class", "button logout-btn");
  logoutButton.addEventListener("click", logoutUser);
  logoutButton.textContent = "Log Out";
  userMenu.appendChild(logoutButton);
}

// The Wikiscore is the total value of the user's collected spots.
let scoreRequest = 0;
export async function updateUserScore() {
  const request = ++scoreRequest;
  const values = await Promise.all(state.usersWikis.map((wiki) =>
    fetchWikiValue(wiki.title).catch((error) => {
      console.error("error getting wikivalue", error);
      return 0;
    })));
  const scoreSign = document.querySelector(".user-score-sign");
  if (request === scoreRequest && scoreSign) {
    scoreSign.textContent = "Your Wikiscore: " + values.reduce((a, b) => a + b, 0);
  }
}

function openAuthWindow() {
  const authWindow = document.createElement("div");
  authWindow.setAttribute("class", "auth-window");
  authWindow.setAttribute("id", "auth-win");
  document.getElementById("body").appendChild(authWindow);

  const closeWindow = document.createElement("div");
  closeWindow.setAttribute("class", "button close-window");
  closeWindow.addEventListener("click", () => authWindow.remove());
  authWindow.appendChild(closeWindow);

  const googleLogin = document.createElement("button");
  googleLogin.setAttribute("class", "google-auth");
  googleLogin.setAttribute("id", "gauth");
  googleLogin.addEventListener("click", signInWithGoogle);
  authWindow.appendChild(googleLogin);
}

function logoutUser() {
  if (!state.user) {
    return;
  }
  if (state.showUserWikis) {
    switchCardList();
  }
  document.querySelector(".user-menu")?.remove();
  document.getElementById("mSpotButton")?.remove();
  document.querySelectorAll(".save-btn").forEach((btn) => btn.remove());

  state.unsubscribeSpots?.();
  state.unsubscribeSpots = null;
  state.usersWikis = [];
  state.titleKeys = {};
  signOutUser();
}
