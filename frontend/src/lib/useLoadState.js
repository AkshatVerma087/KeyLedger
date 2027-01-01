import { useEffect, useRef, useState } from "react";
import { focusHeading, focusPageHeading } from "./focus.js";

/*
  Whether a page, or a part of it, shows its skeletons, its error or its data.
  query:     what useQuery gives
  heading:   a ref to the heading of the part. Leave it out for a whole page.

  loading:   there is no data yet
  failed:    there is no data and the last try failed
  lastError: the error to show when failed
  retry():   loads again. If that works, the focus moves to the heading, because
             the retry button is gone.

  If the data is already on the page, a failed refresh does not hide it.
*/
export function useLoadState({ data, error, refetch }, heading) {
  // A new try clears the error. Keep the last one, so the error screen stays
  // until the data is there.
  const [lastError, setLastError] = useState(null);
  if (error && error !== lastError) setLastError(error);

  const failed = data === undefined && lastError !== null;
  const loading = data === undefined && !failed;

  // After the render, because the data can bring a new heading with it.
  const retried = useRef(false);
  useEffect(() => {
    if (failed || !retried.current) return;
    retried.current = false;
    if (heading) focusHeading(heading.current);
    else focusPageHeading();
  }, [failed, heading]);

  function retry() {
    retried.current = true;
    refetch();
  }

  return { loading, failed, lastError, retry };
}
