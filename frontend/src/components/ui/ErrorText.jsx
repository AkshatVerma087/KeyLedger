// A message about a request that failed. It is always on the page, also without
// a message, so screen readers notice when one appears.
export function ErrorText({ className, children }) {
  return (
    <div role="alert" className={className}>
      {children && (
        <p className="text-small wrap-anywhere text-error">{children}</p>
      )}
    </div>
  );
}
