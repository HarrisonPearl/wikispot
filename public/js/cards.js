// The card lists ("Nearby Wikis" and "My Wikis"), the compass, collecting and
// deleting spots, and the tab buttons.
import { state } from "./state.js";
import { bearingDegrees, distanceMiles } from "./geo.js";
import { fetchNearbyArticles, fetchWikiValue, makeWikiLink } from "./wikipedia.js";
import { deleteSpot, saveSpot } from "./spots.js";

// A spot can be collected when you're within this distance of it.
const COLLECT_RADIUS_MILES = 0.2;
const POSITION_REFRESH_MS = 10000;

let compassCircles = null;
let positionTimer = null;
// Bumped on every rebuild so card-building still in progress for an older
// list stops instead of adding to the new one.
let cardsGeneration = 0;

/////////////
// Building the lists
/////////////

// Asks for orientation (iOS) and location, then builds the card lists.
export function buildCardList() {
  document.querySelector(".start-btn")?.remove();
  if (state.isIOS) {
    DeviceOrientationEvent.requestPermission()
      .then((response) => {
        if (response === "granted") {
          window.addEventListener("deviceorientation", onOrientation, true);
          withPosition(generateCards);
        } else {
          alert("Orientation has to be allowed for the app to function");
        }
      })
      .catch((response) => alert(response));
  } else {
    window.addEventListener("deviceorientationabsolute", onOrientation, true);
    withPosition(generateCards);
  }
}

function withPosition(callback) {
  if (window.navigator.geolocation) {
    window.navigator.geolocation.getCurrentPosition(callback, console.error);
  } else {
    alert("Please enable geolocation services");
  }
}

async function generateCards(position) {
  state.userPosition = position;
  const { latitude, longitude } = position.coords;

  try {
    state.nearbyWikis = await fetchNearbyArticles(latitude, longitude);
  } catch (error) {
    console.error(error);
    return;
  }

  // closest first
  state.usersWikis.sort((a, b) =>
    distanceMiles(a.lat, a.lon, latitude, longitude) - distanceMiles(b.lat, b.lon, latitude, longitude));

  if (document.querySelector(".wikicard")) {
    clearCardList();
  }

  if (!document.querySelector(".bottom-text")) {
    const bottomText = document.createElement("div");
    bottomText.setAttribute("class", "bottom-text hidden");
    bottomText.textContent = "Move To Find More! :)";
    document.getElementById("card-list").appendChild(bottomText);
    window.setTimeout(() => bottomText.classList.remove("hidden"), 1000);
  }

  if (state.usersWikis.length != 0 && !document.querySelector(".coffee-btn")) {
    const coffeeBtn = document.createElement("a");
    coffeeBtn.setAttribute("class", "coffee-btn hidden");
    coffeeBtn.innerHTML = "<pre>Enjoying Wikispots?\nWant to Buy Me a Coffee?\nCool! Thanks!</pre>";
    coffeeBtn.href = "https://buymeacoffee.com/harrisonpearl";
    document.getElementById("user-card-list").appendChild(coffeeBtn);
    window.setTimeout(() => coffeeBtn.classList.remove("hidden"), 1000);
  }

  const generation = ++cardsGeneration;
  addCards([...state.usersWikis], "user", generation);
  addCards([...state.nearbyWikis], "nearby", generation);

  if (state.user && state.usersWikis.length != 0 && !document.getElementById("mSpotButton")) {
    generateTabButtons();
  }

  if (!document.querySelector(".refresh-btn")) {
    const refreshBtn = document.createElement("div");
    refreshBtn.setAttribute("class", "refresh-btn");
    refreshBtn.addEventListener("click", refreshCardList);
    document.getElementById("body").appendChild(refreshBtn);
  }

  // keep distances and compasses up to date as the user moves
  if (!positionTimer) {
    positionTimer = window.setInterval(refreshPosition, POSITION_REFRESH_MS);
  }
}

// Adds cards one at a time, in order, each after its article's value loads.
async function addCards(articles, listType, generation) {
  for (const article of articles) {
    let wikiValue;
    try {
      wikiValue = await fetchWikiValue(article.title);
    } catch (error) {
      console.error("error getting wikivalue", error);
      continue;
    }
    if (generation !== cardsGeneration) {
      return; // the lists were rebuilt meanwhile
    }
    const card = createCard(article, wikiValue, listType);
    if (listType == "user") {
      document.getElementById("user-card-list").insertBefore(card, document.querySelector(".coffee-btn"));
    } else {
      document.getElementById("card-list").insertBefore(card, document.querySelector(".bottom-text"));
    }
    compassCircles = document.querySelectorAll(".compass-circle");
  }
  if (articles.length > 0) {
    refreshPosition();
  }
}

function createCard({ title, lat, lon }, wikiValue, listType) {
  const pos = state.userPosition.coords;
  const distance = distanceMiles(lat, lon, pos.latitude, pos.longitude);
  const angle = bearingDegrees(pos.latitude, pos.longitude, lat, lon);
  const nearby = distance < COLLECT_RADIUS_MILES;
  const canCollect = nearby && !(title in state.titleKeys) && state.user;

  const card = document.createElement("div");
  card.setAttribute("class", "wikicard");
  card.dataset.title = title;
  card.dataset.lat = lat;
  card.dataset.lon = lon;
  card.innerHTML =
    `<a class='cardText' href='${escapeHtml(makeWikiLink(title))}'>${escapeHtml(title)}</a>` +
    `<div class='wiki-value'>${wikiValue}</div>` +
    `<a class='compass' href='https://www.google.com/maps/search/?api=1&query=${lat},${lon}'>` +
      `<div class='distance'>${distance.toFixed(2)} mi</div>` +
      "<div class='arrow'></div>" +
      `<div class='compass-circle${nearby ? " hidden" : ""}' ang='${angle}'></div>` +
      "<div class='my-point'></div>" +
    "</a>" +
    `<div class='button save-btn${canCollect ? "" : " hidden"}'>${canCollect ? "+" : "+ " + wikiValue}</div>` +
    (listType == "user" ?
      "<div class='delete-container-y'><div class='button delete-btn'>...</div></div>" : "");

  card.querySelector(".save-btn").addEventListener("click", (e) => saveWiki(e.currentTarget, title, lat, lon));
  card.querySelector(".delete-btn")?.addEventListener("click", (e) => confirmDelete(e.currentTarget));
  return card;
}

function clearCardList() {
  document.querySelectorAll(".wikicard").forEach((card) => card.remove());
  document.querySelector(".bottom-text")?.remove();
  document.querySelector(".tab-btn-container")?.remove();
  document.querySelector(".coffee-btn")?.remove();
}

function refreshCardList() {
  const refreshBtn = document.querySelector(".refresh-btn");
  refreshBtn.classList.add("refresh-btn-rotate");
  window.setTimeout(() => {
    buildCardList();
    refreshBtn.classList.remove("refresh-btn-rotate");
  }, 1000);
}

/////////////
// Position and compass
/////////////

function refreshPosition() {
  if (window.navigator.geolocation) {
    window.navigator.geolocation.getCurrentPosition(updateCards, console.error);
  }
}

// Updates distances, compass angles and save buttons for a new position.
function updateCards(position) {
  const { latitude, longitude } = position.coords;
  for (const card of document.querySelectorAll(".wikicard")) {
    const lat = parseFloat(card.dataset.lat);
    const lon = parseFloat(card.dataset.lon);
    const distance = distanceMiles(lat, lon, latitude, longitude);
    card.querySelector(".distance").textContent = distance.toFixed(2) + " mi";

    const compassCircle = card.querySelector(".compass-circle");
    compassCircle.classList.toggle("hidden", distance < COLLECT_RADIUS_MILES);
    compassCircle.setAttribute("ang", bearingDegrees(latitude, longitude, lat, lon));

    const isNearbyCard = card.parentElement.id == "card-list";
    if (isNearbyCard && distance < COLLECT_RADIUS_MILES && !(card.dataset.title in state.titleKeys) && state.user) {
      card.querySelector(".save-btn").classList.remove("hidden");
    }
  }
}

// Turns each compass circle to point at its spot.
function onOrientation(e) {
  const heading = e.webkitCompassHeading || Math.abs(e.alpha - 360);
  if (compassCircles) {
    for (const circle of compassCircles) {
      const angle = parseFloat(circle.getAttribute("ang"));
      circle.style.transform = `translate(-50%, -50%) rotate(${-heading + angle}deg)`;
    }
  }
}

/////////////
// Collecting and deleting
/////////////

function saveWiki(saveBtn, title, lat, lon) {
  saveBtn.classList.add("hidden");
  state.refreshFlag = true;

  saveSpot(state.user.uid, { title, lat, lon });

  const savedText = document.createElement("div");
  savedText.setAttribute("class", "saved-text");
  savedText.textContent = "saved";
  saveBtn.parentElement.appendChild(savedText);

  if (!document.querySelector(".tab-btn-container")) {
    generateTabButtons();
  }

  window.setTimeout(() => {
    savedText.classList.add("faded");
    window.setTimeout(() => savedText.remove(), 2000);
  }, 2000);
}

function confirmDelete(deleteBtn) {
  const container = deleteBtn.parentElement;
  deleteBtn.remove();
  container.classList.add("delete-container-y-expanded");

  const message = document.createElement("div");
  message.setAttribute("class", "delete-messege");
  message.textContent = "delete wikispot?";
  container.appendChild(message);

  const choices = document.createElement("div");
  choices.setAttribute("class", "delete-container-x");
  container.appendChild(choices);

  const yesBtn = document.createElement("div");
  yesBtn.setAttribute("class", "delete-btn-yes");
  yesBtn.textContent = "yes";
  yesBtn.addEventListener("click", () => deleteCard(container.closest(".wikicard")));
  choices.appendChild(yesBtn);

  const noBtn = document.createElement("div");
  noBtn.setAttribute("class", "delete-btn-no");
  noBtn.textContent = "cancel";
  noBtn.addEventListener("click", () => cancelDelete(container));
  choices.appendChild(noBtn);
}

function deleteCard(card) {
  state.refreshFlag = true;
  const title = card.dataset.title;

  deleteSpot(state.user.uid, state.titleKeys[title]);
  delete state.titleKeys[title];

  card.classList.add("faded");
  window.setTimeout(() => {
    card.classList.add("shrunk");
    window.setTimeout(() => {
      card.remove();
      state.usersWikis = state.usersWikis.filter((wiki) => wiki.title !== title);
    }, 1000);
  }, 1000);

  // check if deleting the last (only) user wiki
  if (state.showUserWikis && state.usersWikis.length == 0) {
    state.initialTab = true;
    switchCardList();
  }
}

function cancelDelete(container) {
  container.querySelector(".delete-messege").remove();
  container.querySelector(".delete-container-x").remove();
  container.classList.remove("delete-container-y-expanded");

  const deleteBtn = document.createElement("div");
  deleteBtn.setAttribute("class", "button delete-btn");
  deleteBtn.textContent = "...";
  deleteBtn.addEventListener("click", (e) => confirmDelete(e.currentTarget));
  container.appendChild(deleteBtn);
}

/////////////
// Tabs
/////////////

function generateTabButtons() {
  const tabs = document.createElement("div");
  if (state.initialTab) {
    tabs.setAttribute("class", "tab-btn-container tab-btn-container-hidden hidden");
    state.initialTab = false;
  } else {
    tabs.setAttribute("class", "tab-btn-container");
  }
  tabs.setAttribute("id", "mSpotButton");
  document.getElementById("body").insertBefore(tabs, document.querySelector(".card-list-container"));

  const nearbyTab = document.createElement("button");
  nearbyTab.setAttribute("class", "button tab-btn" + (state.showUserWikis ? " tab-active" : ""));
  nearbyTab.setAttribute("id", "nwButton");
  nearbyTab.textContent = "Nearby Wikis";
  nearbyTab.addEventListener("click", switchCardList);
  nearbyTab.disabled = !state.showUserWikis;
  tabs.appendChild(nearbyTab);

  const userTab = document.createElement("button");
  userTab.setAttribute("class", "button tab-btn" + (state.showUserWikis ? "" : " tab-active"));
  userTab.setAttribute("id", "uwButton");
  userTab.textContent = "My Wikis";
  userTab.addEventListener("click", switchCardList);
  userTab.disabled = state.showUserWikis;
  tabs.appendChild(userTab);

  window.setTimeout(() => tabs.classList.remove("tab-btn-container-hidden"), 500);
}

// Slides between the "Nearby Wikis" and "My Wikis" lists.
export function switchCardList() {
  if (state.refreshFlag) {
    buildCardList();
    state.refreshFlag = false;
  }
  state.showUserWikis = !state.showUserWikis;
  const container = document.querySelector(".card-list-container");
  const nearbyList = document.getElementById("card-list");
  const userList = document.getElementById("user-card-list");
  const userTab = document.getElementById("uwButton");
  const nearbyTab = document.getElementById("nwButton");
  const logoutButton = document.querySelector(".logout-btn");
  logoutButton.disabled = true;
  userTab.disabled = true;
  nearbyTab.disabled = true;

  nearbyList.classList.remove("collapsed");
  userList.classList.remove("collapsed");
  container.classList.toggle("shift-left", state.showUserWikis);
  nearbyTab.classList.toggle("tab-active", state.showUserWikis);
  userTab.classList.toggle("tab-active", !state.showUserWikis);

  window.setTimeout(() => {
    if (state.showUserWikis) {
      nearbyList.classList.add("collapsed");
      nearbyTab.disabled = false;
    } else {
      userList.classList.add("collapsed");
      userTab.disabled = false;
    }
    logoutButton.disabled = false;
  }, 1000);
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
