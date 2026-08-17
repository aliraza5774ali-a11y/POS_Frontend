/**
 * Single source of truth for environment-derived values.
 *
 * Import from here instead of touching import.meta.env directly — that's how
 * the app previously ended up with two different variable names for the API
 * (VITE_API_URL and VITE_API_BASE_URL) plus a hardcoded localhost in a page
 * component, which all had to be found and fixed separately at deploy time.
 */

function trimSlash(value) {
  return String(value || "").replace(/\/+$/, "");
}

// No hardcoded fallback on purpose — a silent localhost fallback is exactly
// what caused production images to 404 while the app "worked" everywhere
// else. Every environment (.env, .env.production, CI build vars) must set
// VITE_API_BASE_URL explicitly, or the app fails loudly instead of quietly
// pointing at localhost in a deployed build.
if (!import.meta.env.VITE_API_BASE_URL) {
  console.error(
    "[env] VITE_API_BASE_URL is not set. Set it in your .env file (or your " +
      "CI/build environment for production) — e.g. VITE_API_BASE_URL=https://api.pos.afaqmis.com/api"
  );
}

// Including /api in the value keeps it obvious in .env what the API root is.
export const API_BASE_URL = trimSlash(import.meta.env.VITE_API_BASE_URL);
console.log("API_BASE_URL", API_BASE_URL);

// Origin without the /api suffix — needed to build absolute URLs for the
// relative upload paths the backend returns. Derived from API_BASE_URL when
// not set explicitly, so a single correct VITE_API_BASE_URL is enough.
export const API_ORIGIN =
  trimSlash(import.meta.env.VITE_API_ORIGIN) || API_BASE_URL.replace(/\/api$/, "");

export const APP_NAME = import.meta.env.VITE_APP_NAME || "POS";

// Matches vite.config.js `base`; used for router basename so the app also
// works when deployed into a subfolder like /pos.
export const BASE_PATH = import.meta.env.BASE_URL || "/";

/**
 * Turns whatever the API hands back for an image into something the browser
 * can load: absolute URLs pass through, relative paths get the API origin.
 */
export function resolveAssetUrl(url) {
  if (!url) return "";
  if (/^(https?:)?\/\//i.test(url) || url.startsWith("data:")) return url;
  return `${API_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
}