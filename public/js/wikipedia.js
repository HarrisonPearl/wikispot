// Wikipedia lookups: nearby articles, and each article's value.

// Articles with coordinates within 10 km, nearest first.
export async function fetchNearbyArticles(lat, lon) {
  const params = new URLSearchParams({
    action: "query",
    list: "geosearch",
    gscoord: `${lat}|${lon}`,
    gsradius: "10000",
    gslimit: "300",
    format: "json",
    origin: "*",
  });
  const response = await fetch("https://en.wikipedia.org/w/api.php?" + params);
  const data = await response.json();
  return data.query.geosearch;
}

// A wiki's value, from how many people read its article in the last year.
export async function fetchWikiValue(title) {
  const response = await fetch(pageviewsUrl(title));
  const data = await response.json();
  let views = 0;
  for (const month of data.items || []) {
    views += month.views;
  }
  return viewsToValue(views);
}

export function makeWikiLink(title) {
  return "https://en.wikipedia.org/wiki/" + encodeURIComponent(title.replaceAll(" ", "_"));
}

// Monthly page views from a year ago to today.
function pageviewsUrl(title) {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return "https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/all-agents/" +
    encodeURIComponent(title.replaceAll(" ", "_")) +
    `/monthly/${yyyy - 1}${mm}${dd}/${yyyy}${mm}${dd}`;
}

// The power of ten at or below the views, divided by 1,000
// (45,000 views -> 10); fewer than 10,000 views -> 1; no views -> 0.
function viewsToValue(views) {
  const order = Math.floor(Math.log(views) / Math.LN10 + 0.000000001); // because float math
  return Math.ceil(Math.pow(10, order - 3));
}
