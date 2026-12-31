import { useEffect, useState } from "react";
import { cx } from "../../lib/cx.js";

// How long the full bar stays before the button comes back.
const FULL_BAR_MS = 350;

const COLOURS = {
  primary: { button: "bg-text text-bg", bar: "bg-accent" },
  accent: { button: "bg-accent text-on-accent", bar: "bg-text" },
};

/*
  A button that turns into a progress bar while a request runs.

  status: "idle", "pending", "success" or "error", the same words as a
  TanStack Query mutation, so pass mutation.status.

  The bar creeps towards 90% and gets slower. Only "success" fills it. On
  "error" it is a normal button again; the page shows the error message.
  With reduced motion it stays a button and says "Working…".
*/
export function ProgressButton({
  status = "idle",
  variant = "primary",
  disabled = false,
  type = "button",
  onClick,
  className,
  children,
  ...rest
}) {
  const [lastStatus, setLastStatus] = useState(status);
  const [full, setFull] = useState(false);

  // Notice the change from pending to success while rendering, so the button
  // never flashes back between the two.
  if (lastStatus !== status) {
    setLastStatus(status);
    setFull(lastStatus === "pending" && status === "success");
  }

  useEffect(() => {
    if (!full) return;
    const timer = setTimeout(() => setFull(false), FULL_BAR_MS);
    return () => clearTimeout(timer);
  }, [full]);

  const pending = status === "pending";
  const busy = pending || full;
  const blocked = busy || disabled;
  const colours = COLOURS[variant];

  return (
    // The box keeps its height, so nothing around the button moves.
    <div className={cx("relative flex h-12 w-full items-center", className)}>
      <button
        type={type}
        aria-disabled={blocked || undefined}
        aria-busy={busy || undefined}
        onClick={blocked ? (event) => event.preventDefault() : onClick}
        className={cx(
          "relative flex w-full items-center justify-center overflow-hidden rounded-button font-semibold",
          "transition-[height,background-color] duration-press ease-glide",
          busy
            ? "h-2.5 cursor-default bg-line text-text motion-reduce:h-12"
            : "h-12",
          !busy && (disabled ? "bg-raised text-muted" : colours.button),
        )}
        {...rest}
      >
        <span
          aria-hidden="true"
          className={cx(
            "absolute inset-0 origin-left motion-reduce:hidden",
            colours.bar,
            pending && "scale-x-90 transition-[scale] duration-creep ease-creep",
            full && "scale-x-100 transition-[scale] duration-hover",
            !busy && "scale-x-0",
          )}
        />
        <span
          className={cx(
            "relative transition-opacity duration-fade",
            busy && "opacity-0 motion-reduce:hidden",
          )}
        >
          {children}
        </span>
        {busy && (
          <span aria-hidden="true" className="hidden motion-reduce:inline">
            Working…
          </span>
        )}
      </button>
      <span role="status" className="sr-only">
        {pending ? "Working…" : ""}
      </span>
    </div>
  );
}
