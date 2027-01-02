import { Link } from "react-router";
import { cx } from "../../lib/cx.js";

// A line draws itself under the words of a small link under the mouse.
export const QUIET_LINK =
  "inline-flex min-h-11 items-center bg-[linear-gradient(currentColor,currentColor)] bg-[length:0_1px] bg-[position:0_72%] bg-no-repeat transition-[background-size] duration-menu ease-landing hover:bg-[length:100%_1px]";

// The orange button, at the top and at the end of the page. The arrow leaves on
// the right and comes back from the left.
export function CreateFirstKey({ className }) {
  return (
    <Link
      to="/auth?tab=signup"
      className={cx(
        "group inline-flex min-h-15 items-center gap-3.5 rounded-[30px] bg-accent px-6 text-large font-medium whitespace-nowrap text-on-accent min-[901px]:px-7",
        "transition-[padding,scale] duration-menu ease-landing hover:px-8.5 active:scale-[.97]",
        className,
      )}
    >
      Create your first key
      <span aria-hidden="true" className="relative size-5 overflow-hidden">
        <Arrow className="group-hover:translate-x-[110%]" />
        <Arrow className="-translate-x-[110%] group-hover:translate-x-0" />
      </span>
    </Link>
  );
}

function Arrow({ className }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cx(
        "absolute inset-0 transition-[translate] duration-search ease-landing",
        className,
      )}
    >
      <path d="M3 10h14M11 4l6 6-6 6" />
    </svg>
  );
}
