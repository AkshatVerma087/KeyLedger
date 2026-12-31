import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router";

// Shows every shared component. import.meta.env.DEV is false in a production
// build, so the page and its import are removed from it.
const ComponentsPage = import.meta.env.DEV
  ? lazy(() => import("../pages/dev/ComponentsPage.jsx"))
  : null;

export function AppRoutes() {
  return (
    <Suspense fallback={null}>
      <Routes>
        {ComponentsPage && (
          <Route path="/dev/components" element={<ComponentsPage />} />
        )}
        {/* Temporary: shows that the setup works. The real pages replace it. */}
        <Route path="*" element={<p className="p-6">APILedger</p>} />
      </Routes>
    </Suspense>
  );
}
