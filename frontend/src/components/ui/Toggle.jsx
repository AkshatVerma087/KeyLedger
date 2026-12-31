import { useId, useState } from "react";
import { cx } from "../../lib/cx.js";

// A switch with its label. The knob squashes as it slides across.
export function Toggle({ label, checked, onChange, disabled = false, className }) {
  const id = useId();
  // The knob only moves after a click, not when the page opens.
  const [moved, setMoved] = useState(false);

  function flip() {
    if (disabled) return;
    setMoved(true);
    onChange(!checked);
  }

  return (
    <div
      className={cx(
        "flex min-h-11 items-center justify-between gap-4",
        disabled && "opacity-45",
        className,
      )}
    >
      <label htmlFor={id} className="flex min-h-11 flex-1 items-center">
        {label}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-disabled={disabled || undefined}
        onClick={flip}
        className={cx(
          "group relative h-8 w-13.5 shrink-0 rounded-full transition-colors duration-color",
          // A touch area of 46px around the 32px switch.
          "before:absolute before:-inset-1.75",
          checked ? "bg-text" : "bg-input",
        )}
      >
        <span
          className={cx(
            "absolute top-1 h-6 w-6 rounded-full bg-bg group-active:w-7.5",
            checked ? "left-6.5 group-active:left-5" : "left-1",
            moved && (checked ? "animate-toggle-on" : "animate-toggle-off"),
          )}
        />
      </button>
    </div>
  );
}
