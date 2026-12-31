import { Link } from "react-router";

export function Logo() {
  return (
    <Link
      to="/"
      translate="no"
      className="flex min-h-11 items-center gap-2.5 text-logo"
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="7" cy="12" r="4" />
        <path d="M11 12h10M17 12v4M21 12v3" />
      </svg>
      APILedger
    </Link>
  );
}
