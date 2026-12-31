import { matchPath } from "react-router";

const HOME = "/dashboard";

// The pages that need a login. Nothing else is a place to return to.
const PAGES = [
  "/dashboard",
  "/keys",
  "/keys/:id",
  "/logs",
  "/playground",
  "/profile",
];

// "/logs?page=2" gives "/auth?next=/logs%3Fpage%3D2"
export function loginAddress(page) {
  return `/auth?next=${encodeURIComponent(page).replaceAll("%2F", "/")}`;
}

/*
  Where to go after the login. Anyone can put anything in a link to
  /auth?next=..., so only our own pages are accepted. The browser's own URL
  reader decides what the address means, tricks like "//evil.com" included.
*/
export function safeReturnAddress(next) {
  if (!next?.startsWith("/")) return HOME;

  const base = "http://apiledger.invalid";
  let url;
  try {
    url = new URL(next, base);
  } catch {
    return HOME;
  }

  const isOurPage =
    url.origin === base && PAGES.some((page) => matchPath(page, url.pathname));
  return isOurPage ? url.pathname + url.search : HOME;
}
