const FOCUSABLE =
  'a[href], button, input, select, textarea, [tabindex="0"]';

export const focusable = (container) =>
  [...container.querySelectorAll(FOCUSABLE)].filter(
    (element) =>
      !element.disabled &&
      element.tabIndex >= 0 &&
      element.getClientRects().length > 0,
  );

// Focus without the page jumping to the element.
export const focusQuietly = (element) => element?.focus({ preventScroll: true });

// Headings can't have the focus by themselves.
export function focusHeading(heading) {
  if (!heading) return;
  heading.tabIndex = -1;
  focusQuietly(heading);
}

// After a page change, so screen readers read out where the user is now.
export const focusPageHeading = () =>
  focusHeading(document.querySelector("main h1"));

// Call on keydown. Tab goes round inside the container instead of leaving it.
export function keepTabInside(event, container) {
  if (event.key !== "Tab") return;

  const elements = focusable(container);
  const first = elements[0];
  const last = elements.at(-1);
  const current = document.activeElement;
  if (!first) return event.preventDefault();

  const isOutside = !elements.includes(current);
  if (event.shiftKey && (current === first || isOutside)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && current === last) {
    event.preventDefault();
    first.focus();
  }
}

// Which option an arrow key, Home or End moves to. null for any other key.
export function nextIndex(key, current, count) {
  if (key === "ArrowRight" || key === "ArrowDown") return (current + 1) % count;
  if (key === "ArrowLeft" || key === "ArrowUp")
    return (current - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}
