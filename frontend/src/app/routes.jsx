import { Route, Routes } from "react-router";

// Temporary: shows that the setup works. The real pages replace it.
export function AppRoutes() {
  return (
    <Routes>
      <Route path="*" element={<p className="p-6">APILedger</p>} />
    </Routes>
  );
}
