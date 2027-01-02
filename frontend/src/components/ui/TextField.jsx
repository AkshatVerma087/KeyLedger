import { useId, useState } from "react";
import { cx } from "../../lib/cx.js";
import { Toggle } from "./Toggle.jsx";

/*
  A labelled input. The line below it shows the error, or else the hint. That
  line always takes up space, so an error does not push the page down.

  For type="password":
  - revealLabel="Show password" adds a toggle below the field
  - or pass revealed yourself, when one toggle controls two fields

  errorId: the id of a line elsewhere that shows the error, for a form with one
  line for all its fields. The field then has no line of its own, except for a
  hint, and error only has to be true or false.
*/
export function TextField({
  label,
  hint,
  error,
  errorId,
  type = "text",
  revealLabel,
  revealed,
  className,
  ...rest
}) {
  const id = useId();
  const noteId = `${id}-note`;
  const [shown, setShown] = useState(false);

  const ownError = errorId ? undefined : error;
  const hasLine = !errorId || hint;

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
        aria-describedby={
          cx(hasLine && noteId, error && errorId) || undefined
        }
        className={cx(
          "h-12 w-full rounded-field bg-transparent text-body placeholder:text-muted placeholder:opacity-100",
          // The thicker border takes its extra pixel from the padding.
          error ? "border-2 border-accent px-3.75" : "border border-input px-4",
        )}
        {...passwordProps}
        {...rest}
      />
      {hasLine && (
        <p
          id={noteId}
          aria-live="polite"
          className={cx(
            "min-h-5.5 text-small leading-5.5",
            ownError ? "text-error" : "text-muted",
          )}
        >
          {ownError || hint}
        </p>
      )}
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
