import { useEffect, useLayoutEffect, useRef } from "react";
import { Outlet, ScrollRestoration, useLocation } from "react-router";
import { LoadingBar } from "../components/layout/LoadingBar.jsx";
import { focusPageHeading } from "../lib/focus.js";
import { removeLoader } from "../lib/startup.js";

// Around every page. What has to happen when the page changes is here.
export function Root() {
  const { pathname } = useLocation();
  const lastPathname = useRef(pathname);

  // The router shows Root when the code of the first page is ready.
  useLayoutEffect(removeLoader, []);

  // Not on the first page, so the first Tab still reaches "Skip to content".
  // Not when only the search part changes, for example a filter.
  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    focusPageHeading();
  }, [pathname]);

  return (
    <>
      <LoadingBar />
      <Outlet />
      {/* A new page starts at the top. Back and Forward go to where the page
          was. */}
      <ScrollRestoration />
    </>
  );
}
