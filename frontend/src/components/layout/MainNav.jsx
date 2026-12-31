import { NavLink } from "react-router";
import { cx } from "../../lib/cx.js";

const LINKS = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/keys", label: "API Keys" }, // also highlighted on /keys/:id
  { to: "/logs", label: "Logs" },
  { to: "/playground", label: "Playground" },
  { to: "/profile", label: "Profile" },
];

// NavLink sets aria-current="page" on the highlighted link.
export function MainNav() {
  return (
    <nav
      aria-label="Main"
      // Below the logo on a phone. It wraps on the very narrowest screens.
      className="flex w-full flex-wrap justify-between rounded-menu bg-raised p-1 min-[861px]:w-auto"
    >
      {LINKS.map(({ to, label }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cx(
              "flex min-h-11 min-w-11 items-center justify-center rounded-full whitespace-nowrap transition-[background-color] duration-nav",
              "px-1 text-micro min-[380px]:px-1.75 min-[861px]:px-4.5 min-[861px]:text-body",
              isActive
                ? "bg-text font-medium text-bg focus-visible:outline-text"
                : "hover:bg-line",
            )
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
