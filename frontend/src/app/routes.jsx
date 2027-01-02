import { createBrowserRouter } from "react-router";
import { AppLayout } from "../components/layout/AppLayout.jsx";
import { AppError, PageError } from "../components/layout/PageError.jsx";
import { PlainLayout } from "../components/layout/PlainLayout.jsx";
import { Button } from "../components/ui/Button.jsx";
import {
  LoggedInPages,
  LoginCheckError,
} from "../features/auth/LoggedInPages.jsx";
import { requireLogin, skipIfLoggedIn } from "../features/auth/loginChecks.js";
import { watchSession } from "../features/auth/session.js";
import { LOGGED_IN_ROUTE } from "../features/auth/useAuth.js";
import { LandingLayout } from "../features/landing/LandingLayout.jsx";
import { Root } from "./Root.jsx";

/*
  One page. Its code loads when someone opens it. If that fails, or the page
  crashes, only this page is replaced by the error screen: the layout around
  it, with the nav, stays.

  A failed load must not reject here. React Router would then hide the layout
  too and leave the screen empty. The page throws the error instead.
*/
const page = (path, load) => ({
  path,
  lazy: async () => {
    try {
      return { Component: (await load()).default };
    } catch (error) {
      return {
        Component: () => {
          throw error;
        },
      };
    }
  },
  errorElement: <PageError />,
});

export const router = createBrowserRouter([
  {
    element: <Root />,
    errorElement: <AppError />,
    // Nothing: the loader in index.html covers the page until Root shows.
    hydrateFallbackElement: <></>,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            id: LOGGED_IN_ROUTE,
            loader: requireLogin,
            element: <LoggedInPages />,
            errorElement: <LoginCheckError />,
            children: [
              page("/dashboard", () => import("../pages/DashboardPage.jsx")),
              page("/keys", () => import("../pages/KeysPage.jsx")),
              page("/keys/:id", () => import("../pages/KeyDetailsPage.jsx")),
              page("/logs", () => import("../pages/LogsPage.jsx")),
              page("/playground", () => import("../pages/PlaygroundPage.jsx")),
              page("/profile", () => import("../pages/ProfilePage.jsx")),
            ],
          },
        ],
      },
      {
        element: <LandingLayout />,
        children: [page("/", () => import("../pages/LandingPage.jsx"))],
      },
      {
        element: <PlainLayout />,
        children: [page("*", () => import("../pages/NotFoundPage.jsx"))],
      },
      {
        element: (
          <PlainLayout
            link={
              <Button variant="link" to="/">
                Back to home
              </Button>
            }
          />
        ),
        children: [
          {
            ...page("/auth", () => import("../pages/AuthPage.jsx")),
            loader: skipIfLoggedIn,
          },
        ],
      },
      // Shows every shared component. import.meta.env.DEV is false in a
      // production build, so the page and its import are removed from it.
      ...(import.meta.env.DEV
        ? [page("/dev/components", () => import("../pages/dev/ComponentsPage.jsx"))]
        : []),
    ],
  },
]);

watchSession(router);
