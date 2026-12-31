/*
  A status in words, such as "Active". With attention it stands out in orange,
  for example "Expires 10 Jan". Colour alone never carries the meaning.
*/
export function StatusLabel({ attention = false, children }) {
  if (!attention) return <span>{children}</span>;
  return (
    <span className="inline-block bg-accent px-2.5 py-0.75 align-middle text-small font-medium text-on-accent">
      {children}
    </span>
  );
}
