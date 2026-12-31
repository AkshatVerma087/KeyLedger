import { useEffect } from "react";

// The text in the browser tab, for example "Logs | APILedger".
export function useTabTitle(title) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
