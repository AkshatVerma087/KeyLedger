/*
  Fills the place of a list or page with nothing to show: a heading, one line
  of text and what to do next.
  picture: what goes on the right, below the text on a phone
*/
export function EmptyState({
  title,
  text,
  action,
  picture,
  heading: Heading = "h2",
}) {
  return (
    <div className="grid w-full items-center gap-x-18 gap-y-7 border-t border-line py-9 min-[861px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[861px]:py-13">
      <div>
        <Heading className="text-[clamp(1.875rem,3.6vw,3.125rem)] leading-[1.15] font-[380] tracking-[-.04em]">
          {title}
        </Heading>
        {/* A status, so a changed text is read out. */}
        <p role="status" className="mt-3 mb-6 max-w-105 text-large text-muted">
          {text}
        </p>
        {action}
      </div>
      {picture}
    </div>
  );
}
