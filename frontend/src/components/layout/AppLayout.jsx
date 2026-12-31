import { Outlet } from "react-router";
import { Frame } from "./Frame.jsx";
import { MainNav } from "./MainNav.jsx";

// The pages behind the login.
export function AppLayout() {
  return (
    <Frame nav={<MainNav />} className="pt-6 pb-20">
      <Outlet />
    </Frame>
  );
}
