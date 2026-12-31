import { Button } from "../components/ui/Button.jsx";
import { useTabTitle } from "../lib/useTabTitle.js";

// The key goes to the lock, turns both ways, does not fit and goes back.
const TRY_THE_LOCK = `
  @keyframes try-the-lock {
    0%, 55%, 100% { transform: none; }
    10%, 34% { transform: translateX(-26px); }
    16%, 28% { transform: translateX(-26px) rotate(-4deg); }
    22% { transform: translateX(-26px) rotate(4deg); }
    46% { transform: none; }
  }
`;

export default function NotFoundPage() {
  useTabTitle("Page not found | APILedger");

  return (
    <div className="reveal">
      <Picture />
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-7">
        <div>
          <h1 className="text-[clamp(2.375rem,5vw,4.375rem)] font-[350] tracking-[-.045em]">
            No key fits this page
          </h1>
          <p className="mt-3.5 text-lead text-muted">
            The address may be wrong, or the page has moved.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
          <Button variant="accent" to="/dashboard">
            Go to dashboard
          </Button>
          <Button variant="link" to="/">
            Back to home
          </Button>
        </div>
      </div>
    </div>
  );
}

// "404" with a lock for the zero, and a key next to it.
function Picture() {
  const four =
    "fill-text font-wide text-[430px] leading-none font-[350] tracking-[-.04em]";
  return (
    <svg
      viewBox="0 0 1160 360"
      role="img"
      aria-label="404. A key that does not fit its lock."
      className="my-[clamp(24px,5vw,56px)] block h-auto w-full"
    >
      <style>{TRY_THE_LOCK}</style>
      <text x="0" y="330" aria-hidden="true" className={four}>
        4
      </text>
      <circle cx="470" cy="180" r="150" className="fill-text" />
      <circle cx="470" cy="150" r="30" className="fill-bg" />
      <path d="M456 168h28l14 78h-56z" className="fill-bg" />
      <text x="640" y="330" aria-hidden="true" className={four}>
        4
      </text>
      <g transform="translate(236 -56) scale(.8)">
        <g
          strokeWidth="20"
          className="origin-[78%_50%] animate-[try-the-lock_5s_1s_var(--ease-glide)_infinite] fill-none stroke-accent [transform-box:fill-box]"
        >
          <circle cx="1088" cy="180" r="50" />
          <path d="M1038 180H900M930 180v44M966 180v32" />
        </g>
      </g>
    </svg>
  );
}
