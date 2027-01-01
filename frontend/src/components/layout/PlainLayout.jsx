import { Outlet } from "react-router";
import { Frame } from "./Frame.jsx";

// The landing, login and 404 pages: no nav. link is for the header.
export function PlainLayout({ link }) {
  return (
    <Frame link={link} className="pb-18">
      <Outlet />
    </Frame>
  );
}
