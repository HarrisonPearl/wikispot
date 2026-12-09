// State shared between the app's modules.
export const state = {
  user: null,              // signed-in Firebase user, or null
  unsubscribeSpots: null,  // stops listening to the user's saved spots

  usersWikis: [],          // the user's collected spots: {title, lat, lon}
  titleKeys: {},           // collected title -> database key (for deleting)
  nearbyWikis: [],         // nearby articles from Wikipedia: {title, lat, lon, ...}
  userPosition: null,      // last GeolocationPosition

  showUserWikis: false,    // "My Wikis" tab is showing
  initialTab: true,        // the tab buttons haven't been shown yet
  refreshFlag: false,      // spots changed; rebuild the cards on the next tab switch
  isIOS: false,
};
