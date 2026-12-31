import { useEffect, useState } from "react";
import { cx } from "../../lib/cx.js";
import { Button } from "./Button.jsx";

const COPIED_MS = 2000;

/*
  Copies text and says "Copied". Browsers can refuse, for example without
  HTTPS. Then it says so next to the button, and the message stays.
*/
export function CopyButton({
  text,
  label = "Copy",
  variant = "outline",
  size,
  className,
}) {
  const [result, setResult] = useState("idle");
  const copied = result === "copied";

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setResult("idle"), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  }

  return (
    <div className={cx("inline-flex flex-wrap items-center", className)}>
      <Button variant={variant} size={size} onClick={copy} className="grow">
        {/* Both words take up space, so the button keeps its width. */}
        <span className="grid *:col-start-1 *:row-start-1">
          <span className={copied ? "invisible" : undefined}>{label}</span>
          <span className={copied ? undefined : "invisible"}>Copied</span>
        </span>
      </Button>
      <span role="status" className="text-small text-error">
        {copied && <span className="sr-only">Copied</span>}
        {result === "failed" && (
          <span className="block px-3 py-1">
            Couldn’t copy. Select the text instead.
          </span>
        )}
      </span>
    </div>
  );
}
