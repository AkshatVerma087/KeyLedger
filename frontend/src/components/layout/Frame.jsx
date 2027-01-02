import { useRef } from "react";
import { cx } from "../../lib/cx.js";
import { Logo } from "./Logo.jsx";

// What both layouts share: the skip link, the header with the logo, and main.
// link: a single link on the right of the header, where there is no nav
// wide: the width of the landing page
export function Frame({ nav, link, wide = false, className, children }) {
  const main = useRef(null);
  const width = wide
    ? "mx-auto max-w-landing px-gutter-landing"
    : "mx-auto max-w-page px-gutter";

  // Without preventDefault, "#main" would become an extra step for Back.
  function skipToContent(event) {
    event.preventDefault();
    main.current.focus();
  }

  return (
    <>
      <a
        href="#main"
        onClick={skipToContent}
        className="absolute -top-20 left-4 z-30 rounded-skip bg-text px-4.5 py-3 text-bg focus:top-2 focus-visible:outline-text"
      >
        Skip to content
      </a>
      <header
        className={cx(
          width,
          "flex flex-wrap items-center justify-between gap-x-6 gap-y-3",
          nav ? "py-3.5 min-[861px]:py-4.5" : "py-4.5",
        )}
      >
        <Logo />
        {nav}
        {link}
      </header>
      <main
        id="main"
        ref={main}
        tabIndex={-1}
        className={cx(width, "outline-none", className)}
      >
        {children}
      </main>
    </>
  );
}
