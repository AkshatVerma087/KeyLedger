import { cx } from "../../lib/cx.js";

/*
  Fills the place of a list or page with nothing to show: a heading, one line
  of text and what to do next.
  picture: what goes on the right, below the text on a phone
  compact: for a part of a page, such as a card. The picture is always below.
*/
export function EmptyState({
  title,
  text,
  action,
  picture,
  compact = false,
  heading: Heading = "h2",
}) {
  return (
    <div
      className={cx(
        "grid w-full border-t border-line",
        compact
          ? "gap-y-5 py-5"
          : "items-center gap-x-18 gap-y-7 py-9 min-[861px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[861px]:py-13",
      )}
    >
      <div>
        <Heading
          className={
            compact
              ? "text-heading"
              : "text-[clamp(1.875rem,3.6vw,3.125rem)] leading-[1.15] font-[380] tracking-[-.04em]"
          }
        >
          {title}
        </Heading>
        {/* A status, so a changed text is read out. */}
        <p
          role="status"
          className={cx(
            "max-w-105 text-muted",
            compact ? "mt-1.5" : "mt-3 mb-6 text-large",
            compact && action && "mb-4",
          )}
        >
          {text}
        </p>
        {action}
      </div>
      {picture}
    </div>
  );
}
