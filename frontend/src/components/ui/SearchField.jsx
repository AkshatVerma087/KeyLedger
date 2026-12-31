import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { cx } from "../../lib/cx.js";
import { focusQuietly } from "../../lib/focus.js";
import { SearchIcon } from "./icons.jsx";

/*
  A round button that unrolls into a search box. Closing it, with the button
  or Escape, clears the search and puts focus back on the button.
*/
export function SearchField({
  label,
  placeholder,
  value,
  onChange,
  className,
}) {
  // Already open if the page loads with a search in it.
  const [open, setOpen] = useState(value !== "");
  const input = useRef(null);
  const button = useRef(null);

  function openSearch() {
    // flushSync puts the input on the page now, so it can take focus.
    flushSync(() => setOpen(true));
    focusQuietly(input.current);
  }

  function closeSearch() {
    setOpen(false);
    onChange("");
    focusQuietly(button.current);
  }

  function onKeyDown(event) {
    if (event.key !== "Escape" || !open) return;
    // Only the search closes, not a dialog around it.
    event.preventDefault();
    event.stopPropagation();
    closeSearch();
  }

  return (
    <div
      onKeyDown={onKeyDown}
      className={cx(
        "flex h-11.5 items-center overflow-hidden rounded-full bg-raised transition-[width] duration-search ease-glide",
        open
          ? "w-[min(280px,58vw)] inset-ring-[1.5px] inset-ring-text"
          : "w-11.5",
        className,
      )}
    >
      <button
        ref={button}
        type="button"
        aria-label={open ? "Close search" : label}
        aria-expanded={open}
        onClick={open ? closeSearch : openSearch}
        className="flex size-11.5 shrink-0 items-center justify-center rounded-full focus-visible:-outline-offset-5"
      >
        <SearchIcon
          className={cx(
            "transition-transform duration-search ease-glide",
            open && "-rotate-90",
          )}
        />
      </button>
      {open && (
        <input
          ref={input}
          type="search"
          autoComplete="off"
          aria-label={label}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          // The ring around the whole box shows the focus.
          className="h-11 min-w-0 flex-1 bg-transparent pr-4 outline-none placeholder:text-muted placeholder:opacity-100 [&::-webkit-search-cancel-button]:hidden"
        />
      )}
    </div>
  );
}
