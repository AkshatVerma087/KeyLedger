import { onSessionEnded } from "../../lib/api.js";
import { queryClient } from "../../lib/queryClient.js";
import { getMe } from "./authApi.js";

/*
  Who is logged in is saved here: a user, or null for nobody. It never goes
  out of date by itself, so moving between pages does not ask again. A 401 on
  any request, or another tab, tells us when it changes.
*/
export const meQuery = {
  queryKey: ["me"],
  queryFn: getMe,
  staleTime: Infinity,
  gcTime: Infinity,
};

// Goes up at every login, logout and ended session. See LoggedInPages.
let sessionNumber = 0;
export const getSessionNumber = () => sessionNumber;

const otherTabs = new BroadcastChannel("apiledger-session");

// The next user must never see the data of the last one.
function forgetEverything() {
  queryClient.clear();
  sessionNumber += 1;
}

function changeUser(user) {
  forgetEverything();
  queryClient.setQueryData(meQuery.queryKey, user);
  otherTabs.postMessage("changed"); // says nothing about who
}

export const startSession = (user) => changeUser(user);
export const endSession = () => changeUser(null);

// revalidate() runs the login check of the open page again. That sends the
// user to the right place at once, without waiting for a click.
export function watchSession(router) {
  onSessionEnded(() => {
    const isLoggedIn = queryClient.getQueryData(meQuery.queryKey);
    if (!isLoggedIn) return; // a visitor who was never logged in
    endSession();
    router.revalidate();
  });

  otherTabs.onmessage = () => {
    forgetEverything();
    router.revalidate();
  };
}
