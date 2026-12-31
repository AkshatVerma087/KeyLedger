import { useTabTitle } from "../../lib/useTabTitle.js";

// The heading of a page. It also sets the browser tab, to "Logs | APILedger"
// for the heading "Logs". Pass tab for a different text there.
export function PageTitle({ tab, children }) {
  useTabTitle(tab ?? `${children} | APILedger`);
  return <h1 className="text-title">{children}</h1>;
}
