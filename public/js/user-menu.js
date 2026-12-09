// The Log In button and sign-in window, and the signed-in user's menu
// (greeting, Wikiscore, Log Out).
import { state } from "./state.js";
import {
  USERNAME_PATTERN, logInWithUsername, signInWithGoogle, signOutUser,
  signUpWithUsername, usernameErrorMessage, usernameOf,
} from "./auth.js";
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
  greeting.textContent = "Hi, " + firstName(user.displayName || usernameOf(user) || "");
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

// "Hi, <first name>". (A new username account gets its display name just
// after signing in, so sign-up sets the greeting again.)
function setGreeting(name) {
  const greeting = document.querySelector(".curr-user-sign");
  if (greeting) {
    greeting.textContent = "Hi, " + firstName(name);
  }
}

function firstName(name) {
  return name.split(" ")[0];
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

  // tapping outside the panel closes the window
  const closeWindow = document.createElement("div");
  closeWindow.setAttribute("class", "button close-window");
  closeWindow.addEventListener("click", () => authWindow.remove());
  authWindow.appendChild(closeWindow);

  const panel = document.createElement("div");
  panel.setAttribute("class", "auth-panel");
  panel.innerHTML = `
    <form class="username-form" novalidate>
      <input class="auth-input" name="username" type="text" placeholder="Username"
        autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="20">
      <input class="auth-input" name="password" type="password" placeholder="Password"
        autocomplete="current-password">
      <div class="auth-error" role="alert"></div>
      <div class="auth-buttons">
        <button class="button auth-btn auth-login-btn" type="submit">Log In</button>
        <button class="button auth-btn auth-signup-btn" type="button">Sign Up</button>
      </div>
    </form>
    <div class="auth-or">or</div>
    <button class="google-auth" id="gauth" type="button" aria-label="Sign in with Google"></button>`;
  authWindow.appendChild(panel);

  const form = panel.querySelector(".username-form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    submitUsernameForm(form, "login");
  });
  panel.querySelector(".auth-signup-btn").addEventListener("click", () => submitUsernameForm(form, "signup"));
  panel.querySelector("#gauth").addEventListener("click", signInWithGoogle);
}

async function submitUsernameForm(form, mode) {
  const username = form.elements.username.value.trim();
  const password = form.elements.password.value;
  const errorText = form.querySelector(".auth-error");
  const showError = (message) => { errorText.textContent = message; };

  if (!USERNAME_PATTERN.test(username)) {
    showError("Usernames are 3-20 letters, numbers or _.");
    return;
  }
  if (password.length < 6) {
    showError("Password must be at least 6 characters.");
    return;
  }

  showError("");
  const buttons = form.querySelectorAll("button");
  buttons.forEach((b) => { b.disabled = true; });
  try {
    if (mode == "signup") {
      await signUpWithUsername(username, password);
      setGreeting(username);
    } else {
      await logInWithUsername(username, password);
    }
    // the window closes when the signed-in user arrives (showLoggedIn)
  } catch (error) {
    showError(usernameErrorMessage(error));
    buttons.forEach((b) => { b.disabled = false; });
  }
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
