import { useEffect, useLayoutEffect, useState } from "react";
import { focusPageHeading } from "../../lib/focus.js";
import { removeLoader } from "../../lib/startup.js";
import { useTabTitle } from "../../lib/useTabTitle.js";
import { ErrorState } from "../ui/ErrorState.jsx";

// In place of a page that crashed or whose code did not load.
export function PageError() {
  const [reloading, setReloading] = useState(false);
  useTabTitle("Something went wrong | APILedger");

  // A page can also crash without a page change. Focus would then be lost with
  // the element that had it.
  useEffect(focusPageHeading, []);

  function reload() {
    setReloading(true);
    window.location.reload();
  }

  return (
    <ErrorState
      heading="h1"
      text="Something went wrong. Check your connection and try again."
      retrying={reloading}
      onRetry={reload}
    />
  );
}

// If the layout itself crashes there is no nav left, so this is a full page.
export function AppError() {
  useLayoutEffect(removeLoader, []);
  return (
    <main className="mx-auto max-w-page px-gutter py-10">
      <PageError />
    </main>
  );
}
