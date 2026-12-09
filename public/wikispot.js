let compassCircles;
let compass;
let isIOS;
let isMobile = null;
let usersWikis = [];
let usersWikisTitlesAndKeys = {};
let nearbyWikis = [];
let showUserWikis = false;
let dbRefUserSpots;
let currUser = null;
let userScore = 0;
let userPosition = null;
let initialTab = true;
let refreshFlag = false;

/////////////
// Check for signed in user, load their wikis in userWikis if a user exists
////////////

// Finishes a redirect sign-in if one is in progress; the signed-in user is
// picked up by onAuthStateChanged below.
firebase.auth()
  .getRedirectResult()
  .catch((error) => {
    console.error("sign in failed", error.code, error.message);
  });

firebase.auth().onAuthStateChanged(function(user) {
  if (user) {
    currUser = user;

    let loginBtn = document.querySelector(".login-btn");
    if (loginBtn){
      loginBtn.remove();
    }
    let authWin = document.getElementById("auth-win");
    if (authWin){
      authWin.remove();
    }

    let userMenu = document.createElement('div');
    userMenu.setAttribute("class", "user-menu");
    document.getElementById("body").appendChild(userMenu);

    let currUserSign = document.createElement('div');
    currUserSign.setAttribute("class", "curr-user-sign");
    currUserSign.textContent = "Hi, " + user.displayName.substr(0,user.displayName.indexOf(' '));
    userMenu.appendChild(currUserSign);

    let logoutButton = document.createElement('button');
    logoutButton.setAttribute("class", "button logout-btn");
    logoutButton.addEventListener("click", logoutUser);
    logoutButton.innerHTML = "Log Out";
    userMenu.appendChild(logoutButton);

    dbRefUserSpots = firebase.database().ref()
      .child('users')
      .child(user.uid)
      .child('wikispots');

    dbRefUserSpots.on('value', snap => handleSnap(snap));
  }
  else {
    addStartButton();

    let loginBtn = document.createElement('button');
    loginBtn.setAttribute("class", "button login-btn");
    loginBtn.addEventListener("click", openAuthWindow);
    loginBtn.innerHTML = "<div class='login-text'>Log In</div><div class='login-subtext'>Collect</div>";
    document.getElementById("body").insertBefore(loginBtn, document.querySelector(".title-card").nextSibling);
  }
});

// Shows the "Find" button unless it, or the cards it builds, are already there.
function addStartButton() {
  if (!document.querySelector(".start-btn") && !document.querySelector(".wikicard"))
  {
    let startBtn = document.createElement('button');
    startBtn.setAttribute("class", "button start-btn");
    startBtn.addEventListener("click", buildCardList);
    startBtn.innerHTML = "Find";
    document.getElementById("body").insertBefore(startBtn, document.querySelector(".card-list-container"));
  }
}

function handleSnap(snap) {
  usersWikis = [];
  for (const key in snap.val()){
    // the key is needed to delete the spot later
    usersWikis.push(snap.val()[key]);
    if (!(snap.val()[key].title in usersWikisTitlesAndKeys)){
      usersWikisTitlesAndKeys[snap.val()[key].title] = key;
    }
  }
  getUserScore();
  addStartButton();
}

///////
// init
///////

function init() {
  // return events bring user to last scroll position
  if(/(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|ipad|iris|kindle|Android|Silk|lge |maemo|midp|mmp|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows (ce|phone)|xda|xiino/i.test(navigator.userAgent)
    || /1207|6310|6590|3gso|4thp|50[1-6]i|770s|802s|a wa|abac|ac(er|oo|s\-)|ai(ko|rn)|al(av|ca|co)|amoi|an(ex|ny|yw)|aptu|ar(ch|go)|as(te|us)|attw|au(di|\-m|r |s )|avan|be(ck|ll|nq)|bi(lb|rd)|bl(ac|az)|br(e|v)w|bumb|bw\-(n|u)|c55\/|capi|ccwa|cdm\-|cell|chtm|cldc|cmd\-|co(mp|nd)|craw|da(it|ll|ng)|dbte|dc\-s|devi|dica|dmob|do(c|p)o|ds(12|\-d)|el(49|ai)|em(l2|ul)|er(ic|k0)|esl8|ez([4-7]0|os|wa|ze)|fetc|fly(\-|_)|g1 u|g560|gene|gf\-5|g\-mo|go(\.w|od)|gr(ad|un)|haie|hcit|hd\-(m|p|t)|hei\-|hi(pt|ta)|hp( i|ip)|hs\-c|ht(c(\-| |_|a|g|p|s|t)|tp)|hu(aw|tc)|i\-(20|go|ma)|i230|iac( |\-|\/)|ibro|idea|ig01|ikom|im1k|inno|ipaq|iris|ja(t|v)a|jbro|jemu|jigs|kddi|keji|kgt( |\/)|klon|kpt |kwc\-|kyo(c|k)|le(no|xi)|lg( g|\/(k|l|u)|50|54|\-[a-w])|libw|lynx|m1\-w|m3ga|m50\/|ma(te|ui|xo)|mc(01|21|ca)|m\-cr|me(rc|ri)|mi(o8|oa|ts)|mmef|mo(01|02|bi|de|do|t(\-| |o|v)|zz)|mt(50|p1|v )|mwbp|mywa|n10[0-2]|n20[2-3]|n30(0|2)|n50(0|2|5)|n7(0(0|1)|10)|ne((c|m)\-|on|tf|wf|wg|wt)|nok(6|i)|nzph|o2im|op(ti|wv)|oran|owg1|p800|pan(a|d|t)|pdxg|pg(13|\-([1-8]|c))|phil|pire|pl(ay|uc)|pn\-2|po(ck|rt|se)|prox|psio|pt\-g|qa\-a|qc(07|12|21|32|60|\-[2-7]|i\-)|qtek|r380|r600|raks|rim9|ro(ve|zo)|s55\/|sa(ge|ma|mm|ms|ny|va)|sc(01|h\-|oo|p\-)|sdk\/|se(c(\-|0|1)|47|mc|nd|ri)|sgh\-|shar|sie(\-|m)|sk\-0|sl(45|id)|sm(al|ar|b3|it|t5)|so(ft|ny)|sp(01|h\-|v\-|v )|sy(01|mb)|t2(18|50)|t6(00|10|18)|ta(gt|lk)|tcl\-|tdg\-|tel(i|m)|tim\-|t\-mo|to(pl|sh)|ts(70|m\-|m3|m5)|tx\-9|up(\.b|g1|si)|utst|v400|v750|veri|vi(rg|te)|vk(40|5[0-3]|\-v)|vm40|voda|vulc|vx(52|53|60|61|70|80|81|83|85|98)|w3c(\-| )|webc|whit|wi(g |nc|nw)|wmlb|wonu|x700|yas\-|your|zeto|zte\-/i.test(navigator.userAgent.substr(0,4))){
    isMobile = true;
  }
  if (isMobile){
    window.addEventListener( "pageshow", function ( event ) {
      let historyTraversal = event.persisted || (
        typeof window.performance.getEntriesByType("navigation")[0] != "undefined" &&
        window.performance.getEntriesByType("navigation")[0].type === "back_forward"
      );
      if (historyTraversal) {
        window.scrollTo(0, 1);
      }
    });
  }

  isIOS = (
    navigator.userAgent.match(/(iPod|iPhone|iPad)/) &&
    navigator.userAgent.match(/AppleWebKit/)
  );
}

function refreshCardList() {
  let refBtn = document.querySelector(".refresh-btn");
  refBtn.classList.add("refresh-btn-rotate");
  window.setTimeout(function () {
    buildCardList();
    refBtn.classList.remove("refresh-btn-rotate");
  }, 1000);
}

// card list control

function switchCardList(){
  if (refreshFlag) {
    buildCardList();
    refreshFlag = false;
  }
  showUserWikis = !showUserWikis;
  let cListContainer = document.querySelector(".card-list-container");
  let uWikisButton = document.getElementById("uwButton");
  let nWikisButton = document.getElementById("nwButton");
  let logoutButton = document.querySelector(".logout-btn");
  logoutButton.disabled = true;
  uWikisButton.disabled = true;
  nWikisButton.disabled = true;
  if (showUserWikis) {
    document.getElementById("card-list").classList.remove("collapsed");
    document.getElementById("user-card-list").classList.remove("collapsed");
    cListContainer.classList.add("shift-left");

    nWikisButton.classList.add("tab-active");
    uWikisButton.classList.remove("tab-active");

    window.setTimeout(function () {
      document.getElementById("card-list").classList.add("collapsed");
      nWikisButton.disabled = false;
      logoutButton.disabled = false;
    }, 1000);
  }
  else {
    document.getElementById("card-list").classList.remove("collapsed");
    document.getElementById("user-card-list").classList.remove("collapsed");
    cListContainer.classList.remove("shift-left");

    uWikisButton.classList.add("tab-active");
    nWikisButton.classList.remove("tab-active");

    window.setTimeout(function () {
      document.getElementById("user-card-list").classList.add("collapsed");
      uWikisButton.disabled = false;
      logoutButton.disabled = false;
    }, 1000);
  }
}

// Auth window
function openAuthWindow() {
  let authWindow = document.createElement('div');
  authWindow.setAttribute("class", "auth-window");
  authWindow.setAttribute("id", "auth-win");
  document.getElementById("body").appendChild(authWindow);

  let closeWindow = document.createElement('div');
  closeWindow.setAttribute("class", "button close-window");
  closeWindow.addEventListener("click", closeAuthWindow);
  authWindow.appendChild(closeWindow);

  let googleLogin = document.createElement('button');
  googleLogin.setAttribute("class", "google-auth");
  googleLogin.setAttribute("id", "gauth");
  googleLogin.addEventListener("click", signInWithGoogle);
  authWindow.appendChild(googleLogin);
}

function logoutUser(){
  if (currUser){
    if(showUserWikis){
      switchCardList();
    }

    let currUserSign = document.querySelector(".curr-user-sign");
    if (currUserSign) {
      currUserSign.remove();
    }
    let mySpotsBtn = document.getElementById("mSpotButton");
    if (mySpotsBtn){
      mySpotsBtn.remove();
    }
    let userScoreSign = document.querySelector(".user-score-sign");
    if (userScoreSign){
      userScoreSign.remove();
    }

    document.querySelectorAll(".save-btn").forEach(sb => sb.remove());
    document.querySelector(".logout-btn").remove();

    usersWikis = [];

    firebase.auth().signOut().catch((error) => {
      console.error("sign out failed", error);
    });
  }
}

// Sign in with a popup, falling back to a redirect only if the popup can't be
// opened. (The site initialises Firebase with its own domain as authDomain,
// see index.html, so both work in browsers that block third-party storage.)
function signInWithGoogle(){
  let provider = new firebase.auth.GoogleAuthProvider();
  firebase.auth().signInWithPopup(provider).catch((error) => {
    if (error.code === 'auth/popup-blocked' ||
        error.code === 'auth/operation-not-supported-in-this-environment') {
      firebase.auth().signInWithRedirect(provider);
    } else if (error.code !== 'auth/popup-closed-by-user' &&
               error.code !== 'auth/cancelled-popup-request') {
      console.error("sign in failed", error.code, error.message);
    }
  });
}

function closeAuthWindow(){
  document.getElementById("auth-win").remove();
}

// card list building
function buildCardList(){
  let startBtn = document.querySelector(".start-btn");
  if (startBtn) {
    startBtn.remove();
  }
  // get permissions
  if (isIOS) {
    DeviceOrientationEvent.requestPermission()
      .then((response) => {
        if (response === "granted") {
          window.addEventListener("deviceorientation", handler, true);

          // ask for user position permission, if granted, generate cards
          if (window.navigator.geolocation) {
            window.navigator.geolocation
              .getCurrentPosition(generateCards, console.error);
          }
          else {
            alert("Please enable geolocation services");
          }
        } else {
          alert("Orientation has to be allowed for the app to function");
        }
      })
      .catch((response) => alert(response));
  }
  else {
    window.addEventListener("deviceorientationabsolute", handler, true);

    // ask for user position permission, if granted, generate cards
    if (window.navigator.geolocation) {
      window.navigator.geolocation
        .getCurrentPosition(generateCards, console.error);
    }
    else {
      alert("Please enable geolocation services");
    }
  }
}

function refreshPosition(){
  if (window.navigator.geolocation) {
    window.navigator.geolocation
      .getCurrentPosition(refreshCompasses, console.error);
  }
}

function refreshCompasses(userPosition){
  let nearbyList = document.getElementById("card-list");
  let nearbyCards = nearbyList.querySelectorAll(".wikicard");
  let userList = document.getElementById("user-card-list");
  let userCards = userList.querySelectorAll(".wikicard");

  for (let i = 0; i < nearbyCards.length && i < nearbyWikis.length; i++){
    let distText = nearbyCards[i].querySelector(".distance");
    let nLat = nearbyCards[i].querySelector(".save-btn").getAttribute("latitude");
    let nLon = nearbyCards[i].querySelector(".save-btn").getAttribute("longitude");
    if (distText){
      let newDist = coordDistance(nLat, nLon, userPosition.coords.latitude, userPosition.coords.longitude, "M");
      distText.innerHTML = newDist.toFixed(2).toString() + " mi";

      if (newDist < 0.2 && nearbyCards[i].querySelector(".compass-circle")) {
        if(!nearbyCards[i].querySelector(".compass-circle").classList.contains('hidden')) nearbyCards[i].querySelector(".compass-circle").classList.add('hidden');
      }

      if (newDist > 0.2 && nearbyCards[i].querySelector(".compass-circle")) {
        if(nearbyCards[i].querySelector(".compass-circle").classList.contains('hidden')) nearbyCards[i].querySelector(".compass-circle").classList.remove('hidden');
      }

      if ((newDist < 0.2 && !(cardTitle(nearbyCards[i]) in usersWikisTitlesAndKeys)) && currUser){
        if(nearbyCards[i].querySelector(".save-btn").classList.contains('hidden')) nearbyCards[i].querySelector(".save-btn").classList.remove('hidden');
      }
    }

    // get compass circles angles if there is a compass circle and update them
    let compassCircle = nearbyCards[i].querySelector(".compass-circle");
    if (compassCircle){
      compassCircle.setAttribute("ang", calcDegreeToPoint(userPosition.coords.latitude, userPosition.coords.longitude, nLat, nLon).toString());
    }
  }

  for (let i = 0; i < userCards.length; i++){
    let distText = userCards[i].querySelector(".distance");
    let uLat = userCards[i].querySelector(".save-btn").getAttribute("latitude");
    let uLon = userCards[i].querySelector(".save-btn").getAttribute("longitude");
    if (distText){
      let newDist = coordDistance(uLat, uLon, userPosition.coords.latitude, userPosition.coords.longitude, "M");
      distText.innerHTML = newDist.toFixed(2).toString() + " mi";

      if (newDist < 0.2 && userCards[i].querySelector(".compass-circle")) {
        if(!userCards[i].querySelector(".compass-circle").classList.contains('hidden')) userCards[i].querySelector(".compass-circle").classList.add('hidden');
      }

      if (newDist > 0.2 && userCards[i].querySelector(".compass-circle")) {
        if(userCards[i].querySelector(".compass-circle").classList.contains('hidden')) userCards[i].querySelector(".compass-circle").classList.remove('hidden');
      }
    }

    // get compass circles angles if there is a compass circle and update them
    let compassCircle = userCards[i].querySelector(".compass-circle");
    if (compassCircle){
      compassCircle.setAttribute("ang", calcDegreeToPoint(userPosition.coords.latitude, userPosition.coords.longitude, uLat, uLon).toString());
    }
  }

  window.setTimeout(function () {
    refreshPosition();
  }, 10000); //10s
}

function generateTabButtons(){
  let mySpotButton = document.createElement('div');
  if (initialTab){
    mySpotButton.setAttribute("class", "tab-btn-container tab-btn-container-hidden hidden");
    initialTab = false;
  }
  else {
    mySpotButton.setAttribute("class", "tab-btn-container");
  }

  mySpotButton.setAttribute("id", "mSpotButton");
  document.getElementById("body").insertBefore(mySpotButton, document.querySelector(".card-list-container"));

  let nWikisButton = document.createElement('button');
  if (showUserWikis){
    nWikisButton.setAttribute("class", "button tab-btn tab-active");
  }
  else{
    nWikisButton.setAttribute("class", "button tab-btn");
  }
  nWikisButton.setAttribute("id", "nwButton");
  nWikisButton.innerHTML = "Nearby Wikis";
  nWikisButton.addEventListener("click", switchCardList);
  mySpotButton.appendChild(nWikisButton);

  let uWikisButton = document.createElement('button');
  if (!showUserWikis){
    uWikisButton.setAttribute("class", "button tab-btn tab-active");
  }
  else{
    uWikisButton.setAttribute("class", "button tab-btn");
  }
  uWikisButton.setAttribute("id", "uwButton");
  uWikisButton.innerHTML = "My Wikis";
  uWikisButton.addEventListener("click", switchCardList);
  mySpotButton.appendChild(uWikisButton);

  if (showUserWikis) {
    uWikisButton.disabled = true;
    nWikisButton.disabled = false;
  }
  else {
    uWikisButton.disabled = false;
    nWikisButton.disabled = true;
  }
  window.setTimeout(function () {
    mySpotButton.classList.remove("tab-btn-container-hidden");
  }, 500);
}

function generateCards(userPos){
  userPosition = userPos;
  let url = "https://en.wikipedia.org/w/api.php";

  let params = {
    action: "query",
    list: "geosearch",
    gscoord: userPosition.coords.latitude.toString() + "|" + userPosition.coords.longitude.toString(),
    gsradius: "10000",
    gslimit: "300",
    format: "json"
  };

  nearbyWikis = [];

  url = url + "?origin=*";
  Object.keys(params).forEach(function(key){url += "&" + key + "=" + params[key];});

  fetch(url)
    .then(function(response){return response.json();})
    .then(function(response) {
      let pages = response.query.geosearch;

      for (let place in pages) {
        nearbyWikis.push(pages[place]);
      }

      // closest first
      usersWikis.sort(
        function(a,b) {
          let aDistanceFromUser = coordDistance(a.lat, a.lon, userPosition.coords.latitude, userPosition.coords.longitude, "M");
          let bDistanceFromUser = coordDistance(b.lat, b.lon, userPosition.coords.latitude, userPosition.coords.longitude, "M");
          return aDistanceFromUser - bDistanceFromUser;
        }
      );

      if (document.querySelector(".wikicard")){
        clearCardList();
      }

      if (!document.querySelector(".bottom-text")){
        let bottomTextElement = document.createElement('div');
        bottomTextElement.setAttribute("class", "bottom-text");
        bottomTextElement.innerHTML = "Move To Find More! :)";
        bottomTextElement.classList.add("hidden");
        document.getElementById("card-list").appendChild(bottomTextElement);
        window.setTimeout(function () {
          bottomTextElement.classList.remove("hidden");
        }, 1000);
      }

      if (usersWikis.length != 0 && !document.querySelector(".coffee-btn")){
        let coffeeBtn = document.createElement('a');
        coffeeBtn.setAttribute("class", "coffee-btn");
        coffeeBtn.innerHTML = "<pre>Enjoying Wikispots?\nWant to Buy Me a Coffee?\nCool! Thanks!</pre>";
        coffeeBtn.href = "https://buymeacoffee.com/harrisonpearl";
        coffeeBtn.classList.add("hidden");
        document.getElementById("user-card-list").appendChild(coffeeBtn);
        window.setTimeout(function () {
          coffeeBtn.classList.remove("hidden");
        }, 1000);
      }

      if (usersWikis.length > 0){
        createCards(0, "user");
      }
      if (nearbyWikis.length > 0){
        createCards(0, "nearby");
      }

      if ((currUser && usersWikis.length != 0) && document.getElementById("mSpotButton") == null){
        generateTabButtons();
      }

      if (!document.querySelector(".refresh-btn")){
        let refBtn = document.createElement('div');
        refBtn.setAttribute("class", "refresh-btn");
        refBtn.addEventListener("click", refreshCardList);
        document.getElementById("body").appendChild(refBtn);
      }
    })
    .catch(function(error){console.error(error);});
}

function createCards(i, listType){
  let title;
  let lat;
  let lon;
  let repeat;
  if (listType == "user"){
    title = usersWikis[i].title;
    lat = usersWikis[i].lat;
    lon = usersWikis[i].lon;
    repeat = (i < usersWikis.length - 1);
  }
  else{
    title = nearbyWikis[i].title;
    lat = nearbyWikis[i].lat;
    lon = nearbyWikis[i].lon;
    repeat = (i < nearbyWikis.length - 1);
  }

  fetch(pageviewsUrl(title))
    .then(response => { return response.json() })
    .then(res => {
      let wikiValue = convert(sumViews(res));

      let distanceFromUser = coordDistance(lat, lon, userPosition.coords.latitude, userPosition.coords.longitude, "M");
      let angleFromUser = calcDegreeToPoint(userPosition.coords.latitude, userPosition.coords.longitude, lat, lon);
      // The title is escaped for HTML here and read back with cardTitle(),
      // so titles containing &, < or quotes survive the round trip.
      let safeTitle = escapeHtml(title);
      let element = document.createElement('div');
      element.setAttribute("class", "wikicard");
      element.innerHTML =
        "<a class='cardText' href='" + escapeHtml(makeWikiLink(title)) + "'>" + safeTitle + "</a>" +
        `<div class='wiki-value'>${wikiValue}</div>` +
        "<a class='compass' href='https://www.google.com/maps/search/?api=1&query=" + lat.toString() + "," + lon.toString() + "'>" +
          "<div class='distance'>" + distanceFromUser.toFixed(2).toString() + " mi</div>" +
          "<div class='arrow'></div>" +
          (distanceFromUser > 0.2 ?
            "<div class='compass-circle' dist=" + distanceFromUser.toString() + " ang=" + angleFromUser.toString() + "></div>" :
            "<div class='compass-circle hidden' dist=" + distanceFromUser.toString() + " ang=" + angleFromUser.toString() + "></div>") +
          "<div class='my-point'></div>" +
        "</a>" +
        (((distanceFromUser < 0.2 && !(title in usersWikisTitlesAndKeys)) && currUser)?
          `<div class="button save-btn" latitude="${lat}" longitude="${lon}">+</div>` :
          `<div class="button save-btn hidden" latitude="${lat}" longitude="${lon}">+ ${wikiValue}</div>`) +
        (listType == "user" ?
          `<div class='delete-container-y'><div class ='button delete-btn'>...</div></div>` : "");

      element.querySelector(".save-btn").addEventListener("click", function () {
        saveWiki(this, title, lat, lon);
      });
      let deleteBtn = element.querySelector(".delete-btn");
      if (deleteBtn) {
        deleteBtn.addEventListener("click", function () { confirmDelete(this); });
      }

      if (listType == "user") {
        document.getElementById("user-card-list").insertBefore(element, document.querySelector(".coffee-btn"));
      }
      else {
        document.getElementById("card-list").insertBefore(element, document.querySelector(".bottom-text"));
      }

      compassCircles = document.querySelectorAll(".compass-circle");

      //if done, update the compass circles list
      if (repeat) {
        createCards(i + 1, listType);
      }
      else{
        refreshPosition();
      }
    })
    .catch(function(error){console.error("error getting wikivalue", error);});
}

function saveWiki(saveBtn, title, lat, lon){
  saveBtn.classList.add('hidden');
  refreshFlag = true;

  dbRefUserSpots.push({ title: title, lat: lat, lon: lon });

  let savedText = document.createElement('div');
  savedText.setAttribute("class", "saved-text");
  savedText.innerHTML = "saved";
  saveBtn.parentElement.appendChild(savedText);

  if (!document.querySelector(".tab-btn-container")){
    generateTabButtons();
  }

  window.setTimeout(function () {
    savedText.classList.add("faded");
    window.setTimeout(function () {
      savedText.remove();
    }, 2000);
  }, 2000);
}

function confirmDelete(dbtn){
  let dcontainer = dbtn.parentElement;
  dbtn.remove();

  dcontainer.classList.add("delete-container-y-expanded");

  let msg = document.createElement('div');
  msg.setAttribute("class", "delete-messege");
  msg.innerHTML = "delete wikispot?";
  dcontainer.appendChild(msg);

  let xcon = document.createElement('div');
  xcon.setAttribute("class", "delete-container-x");
  dcontainer.appendChild(xcon);

  let ybtn = document.createElement('div');
  ybtn.setAttribute("class", "delete-btn-yes");
  ybtn.addEventListener("click", function () { deleteCard(this); });
  ybtn.innerHTML = "yes";
  xcon.appendChild(ybtn);

  let nbtn = document.createElement('div');
  nbtn.setAttribute("class", "delete-btn-no");
  nbtn.addEventListener("click", function () { cancelDelete(this); });
  nbtn.innerHTML = "cancel";
  xcon.appendChild(nbtn);
}

function deleteCard(yesbtn){
  refreshFlag = true;
  let card = yesbtn.parentElement.parentElement.parentElement;
  let title = cardTitle(card);
  let uniKey = usersWikisTitlesAndKeys[title];

  dbRefUserSpots.child(uniKey).remove();
  delete usersWikisTitlesAndKeys[title];

  card.classList.add("faded");
  window.setTimeout(function () {
    card.classList.add("shrunk");
    window.setTimeout(function () {
      card.remove();
      usersWikis = usersWikis.filter(function( wik ) {
        return wik.title !== title;
      });
    }, 1000);
  }, 1000);

  // check if deleting the last  (only) user wiki
  if(showUserWikis && usersWikis.length == 0){
    initialTab = true;
    switchCardList();
  }
}

function cancelDelete(nobtn){
  let xcon = nobtn.parentElement;
  let ycon = xcon.parentElement;
  ycon.querySelector(".delete-messege").remove();
  ycon.querySelector(".delete-container-x").remove();

  ycon.classList.remove("delete-container-y-expanded");

  let delbtn = document.createElement('div');
  delbtn.setAttribute("class", "button delete-btn");
  delbtn.addEventListener("click", function () { confirmDelete(this); });
  delbtn.innerHTML = "...";
  ycon.appendChild(delbtn);
}

// The article title shown on a card (textContent undoes the HTML escaping).
function cardTitle(card) {
  return card.querySelector(".cardText").textContent;
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function makeWikiLink(title) {
  return "https://en.wikipedia.org/wiki/" + encodeURIComponent(title.replaceAll(" ", "_"));
}

// Monthly page views for the last year, used to work out a wiki's value.
function pageviewsUrl(title) {
  let now = new Date();
  let dd = String(now.getDate()).padStart(2, '0');
  let mm = String(now.getMonth() + 1).padStart(2, '0'); 	//January is 0!
  let yyyy = now.getFullYear();
  let today = yyyy + mm + dd;
  let yearago = String(yyyy - 1) + mm + dd;
  return "https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/all-agents/" +
    encodeURIComponent(title.replaceAll(" ", "_")) + `/monthly/${yearago}/${today}`;
}

function sumViews(res) {
  let count = 0;
  if (res.items) {
    for (const month of res.items) {
      count += month.views;
    }
  }
  return count;
}

function coordDistance(lat1, lon1, lat2, lon2, unit) {
	if ((lat1 == lat2) && (lon1 == lon2)) {
		return 0;
	}
	else {
		let radlat1 = Math.PI * lat1/180;
		let radlat2 = Math.PI * lat2/180;
		let theta = lon1-lon2;
		let radtheta = Math.PI * theta/180;
		let dist = Math.sin(radlat1) * Math.sin(radlat2) + Math.cos(radlat1) * Math.cos(radlat2) * Math.cos(radtheta);
		if (dist > 1) {
			dist = 1;
		}
		dist = Math.acos(dist);
		dist = dist * 180/Math.PI;
		dist = dist * 60 * 1.1515;
		if (unit=="K") { dist = dist * 1.609344 }
		if (unit=="N") { dist = dist * 0.8684 }
		return dist;
	}
}

function handler(e) {
  compass = e.webkitCompassHeading || Math.abs(e.alpha - 360);
  if (compassCircles != undefined){
    for (let i = 0; i < compassCircles.length; i++){
      let angleOffset = compassCircles[i].getAttribute("ang");
      compassCircles[i].style.transform = `translate(-50%, -50%) rotate(${-compass + parseFloat(angleOffset)}deg)`;
    }
  }
}

function calcDegreeToPoint(lat1, lon1, lat2, lon2) {
  const phiK = (lat2 * Math.PI) / 180.0;
  const lambdaK = (lon2 * Math.PI) / 180.0;
  const phi = (lat1 * Math.PI) / 180.0;
  const lambda = (lon1 * Math.PI) / 180.0;
  const psi =
    (180.0 / Math.PI) *
    Math.atan2(
      Math.sin(lambdaK - lambda),
      Math.cos(phi) * Math.tan(phiK) -
        Math.sin(phi) * Math.cos(lambdaK - lambda)
    );
  return Math.round(psi);
}

function clearCardList(){
  document.querySelectorAll(".wikicard").forEach(wc => wc.remove());
  let bt = document.querySelector(".bottom-text");
  let tbc = document.querySelector(".tab-btn-container");
  let coffeeBtn = document.querySelector(".coffee-btn");
  if (bt) bt.remove();
  if (tbc) tbc.remove();
  if (coffeeBtn) coffeeBtn.remove();
}

function getUserScore(){
  userScore = 0;
  let userScoreSign = document.querySelector(".user-score-sign");
  if (!userScoreSign){
    userScoreSign = document.createElement('div');
    userScoreSign.setAttribute("class", "user-score-sign");
    userScoreSign.innerHTML = `Your Wikiscore: ${userScore}`;
    document.querySelector(".user-menu").insertBefore(userScoreSign, document.querySelector(".logout-btn"));
  }

  for (const wiki of usersWikis){
    fetch(pageviewsUrl(wiki.title))
      .then(response => { return response.json() })
      .then(res => {
        userScore += convert(sumViews(res));
        userScoreSign.innerHTML = `Your Wikiscore: ${userScore}`;
      })
      .catch(function(error){console.error("error getting wikivalue", error);});
  }
}

// A wiki's value from its yearly page views: the power of ten at or below the
// views, divided by 1,000 (45,000 views -> 10); fewer than 10,000 views -> 1.
function convert(n) {
    let order = Math.floor(Math.log(n) / Math.LN10
                       + 0.000000001); // because float math
    return Math.ceil(Math.pow(10,order - 3));
}

window.onload = init;
