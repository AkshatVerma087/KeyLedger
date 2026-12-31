import { useRef } from "react";
import { cx } from "../../lib/cx.js";
import { nextIndex } from "../../lib/focus.js";

/*
  Pick one of a few options. The highlight glides to the chosen one.

  options: [{ value, label, panelId? }]
  Give every option a panelId when each one shows its own panel; screen
  readers then call them tabs. Without it, for example for a filter, they are
  one choice from a group.

  The arrow keys, Home and End move the choice, as the browser does for radio
  buttons. All options are equally wide.
*/
export function Tabs({ label, options, value, onChange, className }) {
  const buttons = useRef([]);
  const chosen = options.findIndex((option) => option.value === value);
  const hasPanels = options.every((option) => option.panelId);

  function onKeyDown(event) {
    const next = nextIndex(event.key, chosen, options.length);
    if (next === null) return;
    event.preventDefault();
    onChange(options[next].value);
    buttons.current[next].focus();
  }

  return (
    <div
      role={hasPanels ? "tablist" : "radiogroup"}
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cx(
        "relative inline-grid auto-cols-fr grid-flow-col rounded-full bg-raised p-1",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 rounded-full bg-text transition-transform duration-menu ease-glide"
        style={{
          width: `calc((100% - 8px) / ${options.length})`,
          transform: `translateX(${Math.max(chosen, 0) * 100}%)`,
        }}
      />
      {options.map((option, index) => {
        const on = index === chosen;
        return (
          <button
            key={option.value}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            type="button"
            role={hasPanels ? "tab" : "radio"}
            aria-selected={hasPanels ? on : undefined}
            aria-checked={hasPanels ? undefined : on}
            aria-controls={option.panelId}
            tabIndex={index === Math.max(chosen, 0) ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cx(
              "relative min-h-11 rounded-full px-3 font-medium whitespace-nowrap transition-colors duration-color",
              // The outline must not take the text colour here: it would be
              // invisible around the highlight.
              on && "text-bg focus-visible:outline-text",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
