// Entry point: wires sign-in state and the user's saved spots to the page.
import { state } from "./state.js";
import { finishRedirectSignIn, onUserChanged } from "./auth.js";
import { watchSpots } from "./spots.js";
import { buildCardList } from "./cards.js";
import { showLoggedIn, showLoggedOut, updateUserScore } from "./user-menu.js";

const MOBILE_UA = /(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|ipad|iris|kindle|Android|Silk|lge |maemo|midp|mmp|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows (ce|phone)|xda|xiino/i;

function init() {
  // on mobile, coming back to the page (e.g. from a Wikipedia article) returns
  // to the top
  if (MOBILE_UA.test(navigator.userAgent)) {
    window.addEventListener("pageshow", (event) => {
      const navigation = window.performance.getEntriesByType("navigation")[0];
      if (event.persisted || (navigation && navigation.type === "back_forward")) {
        window.scrollTo(0, 1);
      }
    });
  }

  state.isIOS = Boolean(
    navigator.userAgent.match(/(iPod|iPhone|iPad)/) &&
    navigator.userAgent.match(/AppleWebKit/)
  );

  finishRedirectSignIn();
  onUserChanged((user) => {
    state.user = user;
    if (user) {
      showLoggedIn(user);
      state.unsubscribeSpots = watchSpots(user.uid, handleSpots);
    } else {
      addStartButton();
      showLoggedOut();
    }
  });
}

function handleSpots(spots) {
  state.usersWikis = [];
  for (const key in spots) {
    state.usersWikis.push(spots[key]);
    // the key is needed to delete the spot later
    if (!(spots[key].title in state.titleKeys)) {
      state.titleKeys[spots[key].title] = key;
    }
  }
  updateUserScore();
  addStartButton();
}

// Shows the "Find" button unless it, or the cards it builds, are already there.
function addStartButton() {
  if (!document.querySelector(".start-btn") && !document.querySelector(".wikicard")) {
    const startBtn = document.createElement("button");
    startBtn.setAttribute("class", "button start-btn");
    startBtn.addEventListener("click", buildCardList);
    startBtn.textContent = "Find";
    document.getElementById("body").insertBefore(startBtn, document.querySelector(".card-list-container"));
  }
}

init();
