import { useEffect, useRef, useState } from "react";
import { cx } from "../../lib/cx.js";

const BUSY_MS = 1250;

/*
  A button of a demo. Nothing is sent: with busy it shrinks into a bar that
  fills, as the real one does, and then calls onClick.
  solid: a filled button, as wide as its place
*/
export function DemoButton({
  busy = false,
  solid = false,
  onStart,
  onClick,
  className,
  children,
}) {
  const [filling, setFilling] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  function press() {
    if (filling) return;
    if (!busy) return onClick();
    onStart?.();
    setFilling(true);
    timer.current = setTimeout(() => {
      setFilling(false);
      onClick();
    }, BUSY_MS);
  }

  return (
    // The box keeps its height, so nothing around the button moves.
    <div className={cx("flex h-11.5 items-center", className)}>
      <button
        type="button"
        aria-disabled={filling || undefined}
        onClick={press}
        className={cx(
          "relative w-full overflow-hidden rounded-[23px] border text-body font-medium",
          "transition-[height,background-color,border-color,color,scale] duration-skeleton ease-landing",
          filling
            ? "h-2 cursor-default border-transparent bg-line"
            : "h-full active:scale-[.97]",
          !filling &&
            (solid
              ? "border-transparent bg-text text-bg hover:bg-raised hover:text-text"
              : "border-text hover:bg-text hover:text-bg"),
        )}
      >
        <span
          aria-hidden="true"
          className={cx(
            "absolute inset-0 origin-left bg-accent",
            filling
              ? "transition-[scale] duration-1200 ease-[cubic-bezier(.5,.1,.3,1)]"
              : "scale-x-0",
          )}
        />
        <span
          className={cx(
            "relative transition-opacity duration-fade",
            filling && "opacity-0",
          )}
        >
          {children}
        </span>
      </button>
    </div>
  );
}
