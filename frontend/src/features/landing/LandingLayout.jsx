import { Link, Outlet } from "react-router";
import { Frame } from "../../components/layout/Frame.jsx";
import { QUIET_LINK } from "./LandingLinks.jsx";

// The landing page is wider than the others, its text is larger, and it has a
// footer.
export function LandingLayout() {
  // Without preventDefault, "#main" would become an extra step for Back.
  function backToTop(event) {
    event.preventDefault();
    window.scrollTo(0, 0);
    document.getElementById("main").focus({ preventScroll: true });
  }

  return (
    <div className="overflow-x-clip text-large">
      <Frame
        wide
        link={
          <Link to="/auth" className={QUIET_LINK}>
            Log in
          </Link>
        }
      >
        <Outlet />
      </Frame>
      <footer className="mx-auto flex max-w-landing items-center justify-between gap-6 px-gutter-landing pt-5 pb-7 text-body text-muted">
        <span translate="no">APILedger</span>
        <a href="#main" onClick={backToTop} className={QUIET_LINK}>
          Back to top
        </a>
      </footer>
    </div>
  );
}
