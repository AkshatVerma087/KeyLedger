import { Outlet } from "react-router";
import { Frame } from "./Frame.jsx";

// The landing, login and 404 pages: no nav.
export function PlainLayout() {
  return (
    <Frame className="pb-18">
      <Outlet />
    </Frame>
  );
}
