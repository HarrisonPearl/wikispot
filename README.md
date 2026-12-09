# Wikispots

[wikispots.me](https://wikispots.me) shows the Wikipedia articles about places
near you, with a compass pointing to each one. Sign in with a username and password, or with Google, to collect
the ones you visit (within 0.2 miles); each is worth points based on how many
people read its article in the last year.

It is a static site with no build step: everything is in `public/`.

- `public/index.html` — the page; loads `js/main.js`.
- `public/styles.css` — the styles.
- `public/js/` — the app, as ES modules (the Firebase SDK is imported from
  Google's CDN, `www.gstatic.com/firebasejs/<version>/`):
  - `main.js` — entry point: sign-in state and the user's saved spots.
  - `cards.js` — the card lists, compass, collecting/deleting, and tabs.
  - `user-menu.js` — Log In button, sign-in window (username or Google),
    greeting, Wikiscore, Log Out.
  - `firebase.js` — Firebase config and setup (and the emulators on localhost).
  - `auth.js` — username and Google sign-in, and sign-out.
  - `spots.js` — reading and writing saved spots in the Realtime Database.
  - `wikipedia.js` — nearby articles and each article's value.
  - `geo.js` — distance and compass bearing between coordinates.
  - `state.js` — state shared between the modules.

To upgrade Firebase, change the version in the `gstatic.com` import URLs
(all in `firebase.js`, `auth.js` and `spots.js`).

## Services

- **Firebase Hosting** serves the site (project `wikispots-82167`).
- **Firebase Authentication** handles Google sign-in. Sign-in runs on the
  site's own domain (`authDomain` is set to the current hostname in
  `public/js/firebase.js`), so every domain the site is served from must be listed in
  Firebase → Authentication → Settings → Authorized domains, and its
  `https://<domain>/__/auth/handler` must be an authorized redirect URI on the
  "Web client (auto created by Google Service)" OAuth client in Google Cloud.
- **Username accounts** use Firebase's Email/Password sign-in (enabled under
  Authentication → Sign-in method). Each username maps to an address that
  never receives mail: `Harrison` → `harrison@users.wikispots.me` (see
  `public/js/auth.js`), so usernames are not case-sensitive and the display
  name keeps the spelling used at sign-up. There is **no password reset**:
  the Firebase console can't set a password, so recovering an account needs
  the Firebase Admin SDK (`updateUser(uid, { password })`), or the account
  can be deleted from Authentication → Users.
- **Firebase Realtime Database** stores each user's collected spots under
  `users/<uid>/wikispots`.
- **Wikipedia APIs** (no key needed): `geosearch` finds nearby articles and the
  Wikimedia pageviews API gives each article's value.

## Deploying

Pushing to `main` deploys to the live site through GitHub Actions
(`.github/workflows/firebase-hosting-merge.yml`). A pull request gets its own
preview URL, posted as a comment on the PR.

The workflows only deploy hosting. **Database rules are not deployed
automatically**: `database.rules.json` is the record of them, but changes are
made in the Firebase console (Realtime Database → Rules). Keep the two in sync.

## Running locally

The page uses the Firebase emulators when served from `localhost`, so local
testing never touches real data. With the [Firebase CLI](https://firebase.google.com/docs/cli)
(and Java, for the database emulator):

```sh
firebase emulators:start --only hosting,auth,database --project wikispots-82167
```

then open http://localhost:5000. The emulator's sign-in popup lets you create a
fake Google account. Location comes from the browser, so use your browser's
developer tools to set a location if you're not near any Wikipedia articles.
