import { redirect, replace } from "react-router";
import { queryClient } from "../../lib/queryClient.js";
import { loginAddress, safeReturnAddress } from "./returnAddress.js";
import { getSessionNumber, meQuery } from "./session.js";

/*
  Router loaders: they run before a page shows, so nothing private appears
  while we check. The user comes from the saved query; the backend is asked
  only when nothing is saved.
*/

// If the address bar already shows the page we refuse, replace it. Otherwise
// Back would lead to it and be sent away again.
function sendTo(address, request) {
  const isHere = window.location.pathname === new URL(request.url).pathname;
  return isHere ? replace(address) : redirect(address);
}

// For the pages that need a login.
export async function requireLogin({ request }) {
  const user = await queryClient.fetchQuery(meQuery);
  if (user) return { user, sessionNumber: getSessionNumber() };

  const { pathname, search } = new URL(request.url);
  return sendTo(loginAddress(pathname + search), request);
}

// For /auth: someone who is logged in does not need it. If the server cannot
// be reached the login page still opens, at once.
export async function skipIfLoggedIn({ request }) {
  const user = await queryClient
    .fetchQuery({ ...meQuery, retry: false })
    .catch(() => null);
  if (!user) return null;

  const next = new URL(request.url).searchParams.get("next");
  return sendTo(safeReturnAddress(next), request);
}
