import { useEffect, useState } from "react";
import { useNavigation } from "react-router";

// A page that opens faster than this shows no bar, so nothing flickers.
const WAIT_MS = 150;

// While the next page loads, the old one stays and this bar runs along the
// top. It creeps like the bar of a ProgressButton.
export function LoadingBar() {
  const loading = useNavigation().state !== "idle";
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setSlow(true), WAIT_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [loading]);

  return (
    <div role="status">
      {loading && slow && (
        <>
          <span className="sr-only">Loading page</span>
          <span className="fixed inset-x-0 top-0 z-50 h-1 origin-left scale-x-90 bg-accent transition-[scale] duration-creep ease-creep starting:scale-x-0" />
        </>
      )}
    </div>
  );
}
