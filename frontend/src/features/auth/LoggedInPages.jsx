import { useEffect } from "react";
import {
  Outlet,
  useLoaderData,
  useRevalidator,
  useRouteError,
} from "react-router";
import { PageError } from "../../components/layout/PageError.jsx";
import { ErrorState } from "../../components/ui/ErrorState.jsx";
import { ApiError } from "../../lib/api.js";
import { focusPageHeading } from "../../lib/focus.js";
import { useTabTitle } from "../../lib/useTabTitle.js";

// Around the pages that need a login. The key makes a page start again when
// the session changes, so it never keeps showing the last user's data.
export function LoggedInPages() {
  const { sessionNumber } = useLoaderData();
  return <Outlet key={sessionNumber} />;
}

// We could not find out who is logged in. That is not the same as logged out,
// so this does not go to the login page.
export function LoginCheckError() {
  const error = useRouteError();
  return error instanceof ApiError ? (
    <CannotCheck requestId={error.requestId} />
  ) : (
    <PageError />
  );
}

function CannotCheck({ requestId }) {
  const { state, revalidate } = useRevalidator();
  useTabTitle("Can’t reach the server | APILedger");

  // On this screen, and on the page that takes its place after a retry.
  useEffect(() => {
    focusPageHeading();
    return focusPageHeading;
  }, []);

  return (
    <ErrorState
      heading="h1"
      title="We can’t reach the server"
      requestId={requestId}
      retrying={state === "loading"}
      onRetry={revalidate}
    />
  );
}
