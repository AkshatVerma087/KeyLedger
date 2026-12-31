import { useState } from "react";

// One component on the demo page, with its name above it.
export function Example({ title, children }) {
  return (
    <section aria-label={title} className="border-t border-line py-7">
      <h3 className="mb-4 text-muted">{title}</h3>
      <div className="flex flex-wrap items-start gap-4">{children}</div>
    </section>
  );
}

// Stands in for a TanStack Query mutation: runs for ms, then ends in result.
export function useFakeRequest(ms, result = "success") {
  const [status, setStatus] = useState("idle");
  function run() {
    setStatus("pending");
    setTimeout(() => setStatus(result), ms);
  }
  return { status, run };
}
