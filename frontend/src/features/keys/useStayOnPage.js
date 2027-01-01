import { useEffect } from "react";
import { useBeforeUnload, useBlocker } from "react-router";
import { useToast } from "../../components/ui/Toast.jsx";

/*
  While active, links and the Back button do not leave the page, and the
  browser asks before a reload. A new key can't be shown again, so one wrong
  click must not lose it.
  message: shown when someone tries to leave

  The end of the session still goes to the login page: that is a redirect of a
  loader, which a blocker does not stop.
*/
export function useStayOnPage(active, message) {
  const showToast = useToast();
  const blocker = useBlocker(active);

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    blocker.reset();
    showToast(message);
  }, [blocker, message, showToast]);

  useBeforeUnload((event) => {
    if (active) event.preventDefault();
  });
}
