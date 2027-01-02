import { useRef, useState } from "react";
import { nextIndex } from "../../lib/focus.js";
import { GrowPanel } from "./GrowPanel.jsx";
import { ChevronIcon } from "./icons.jsx";

/*
  A button that grows into a list to pick from. The button shows the choice.

  options: [{ value, label, chosenLabel? }]
  chosenLabel: for on the button, when it differs: "Last 7 days" for "7 days"
  Arrow keys, Home and End move through the list. Escape and Tab close it.
*/
export function Menu({
  label,
  options,
  value,
  onChange,
  width = 158,
  openWidth = 220,
  align,
  className,
}) {
  const [open, setOpen] = useState(false);
  const items = useRef([]);
  const chosen = Math.max(
    options.findIndex((option) => option.value === value),
    0,
  );
  const chosenLabel = options[chosen].chosenLabel ?? options[chosen].label;

  function choose(option) {
    setOpen(false);
    if (option.value !== value) onChange(option.value);
  }

  function onListKeyDown(event) {
    // Closing gives focus back to the button, and Tab moves on from there.
    if (event.key === "Tab") return setOpen(false);
    const next = nextIndex(
      event.key,
      items.current.indexOf(document.activeElement),
      options.length,
    );
    if (next === null) return;
    event.preventDefault();
    items.current[next].focus();
  }

  function onButtonKeyDown(event) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (open) items.current[chosen].focus();
    else setOpen(true);
  }

  return (
    <GrowPanel
      label={chosenLabel}
      buttonLabel={`${label}: ${chosenLabel}`}
      iconAfter={
        <ChevronIcon className="shrink-0 transition-transform duration-press ease-spring group-hover:translate-y-0.5 group-aria-expanded:rotate-180" />
      }
      open={open}
      onOpenChange={setOpen}
      width={width}
      openWidth={openWidth}
      align={align}
      popup="menu"
      onButtonKeyDown={onButtonKeyDown}
      className={className}
    >
      <div
        role="menu"
        aria-label={label}
        onKeyDown={onListKeyDown}
        // A long list, for example of keys, scrolls inside the menu.
        className="max-h-[min(380px,60vh)] overflow-y-auto overscroll-contain px-1.5 pb-1.5"
      >
        {options.map((option, index) => (
          <button
            key={option.value}
            ref={(element) => {
              items.current[index] = element;
            }}
            type="button"
            role="menuitemradio"
            aria-checked={index === chosen}
            tabIndex={-1}
            data-autofocus={index === chosen ? "" : undefined}
            onClick={() => choose(option)}
            className="flex min-h-11.5 w-full items-center justify-between gap-3 rounded-field px-4 text-left hover:bg-raised focus-visible:-outline-offset-2"
          >
            <span className="min-w-0 wrap-anywhere">{option.label}</span>
            {index === chosen && <span aria-hidden="true">✓</span>}
          </button>
        ))}
      </div>
    </GrowPanel>
  );
}
