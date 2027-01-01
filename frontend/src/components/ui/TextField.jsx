import { useId, useState } from "react";
import { cx } from "../../lib/cx.js";
import { Toggle } from "./Toggle.jsx";

/*
  A labelled input. The line below it shows the error, or else the hint. That
  line always takes up space, so an error does not push the page down.

  For type="password":
  - revealLabel="Show password" adds a toggle below the field
  - or pass revealed yourself, when one toggle controls two fields
*/
export function TextField({
  label,
  hint,
  error,
  type = "text",
  revealLabel,
  revealed,
  className,
  ...rest
}) {
  const id = useId();
  const noteId = `${id}-note`;
  const [shown, setShown] = useState(false);

  const isPassword = type === "password";
  const isShown = revealed ?? shown;
  const passwordProps = isPassword && {
    autoCapitalize: "none",
    spellCheck: false,
  };

  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        id={id}
        type={isPassword && isShown ? "text" : type}
        aria-invalid={error ? true : undefined}
        aria-describedby={noteId}
        className={cx(
          "h-12 w-full rounded-field bg-transparent text-body placeholder:text-muted placeholder:opacity-100",
          // The thicker border takes its extra pixel from the padding.
          error ? "border-2 border-accent px-3.75" : "border border-input px-4",
        )}
        {...passwordProps}
        {...rest}
      />
      <p
        id={noteId}
        aria-live="polite"
        className={cx(
          "min-h-5.5 text-small leading-5.5",
          error ? "text-error" : "text-muted",
        )}
      >
        {error || hint}
      </p>
      {isPassword && revealLabel && revealed === undefined && (
        <Toggle
          label={revealLabel}
          checked={shown}
          onChange={setShown}
          className="mt-2"
        />
      )}
    </div>
  );
}
