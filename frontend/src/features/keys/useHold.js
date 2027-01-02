import { useCallback, useEffect, useState } from "react";

/*
  A key's dialogs live inside its tag. If the tag left the page because it no
  longer matches the filter, a new full key in such a dialog would be lost. So
  a key is held on the page for as long as something happens to it.
*/

// For the page. heldIds can have the same id more than once.
export function useHeldKeys() {
  const [heldIds, setHeldIds] = useState([]);
  const hold = useCallback((id) => {
    setHeldIds((ids) => [...ids, id]);
    return () =>
      setHeldIds((ids) => {
        const index = ids.indexOf(id);
        return ids.filter((_, other) => other !== index);
      });
  }, []);
  return { heldIds, hold };
}

// For a part of a key. hold: from useHeldKeys, or nothing on a page without a
// filter.
export function useHold(hold, id, isBusy) {
  useEffect(() => {
    if (isBusy) return hold?.(id);
  }, [hold, id, isBusy]);
}
