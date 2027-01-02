import { Button } from "../../components/ui/Button.jsx";
import { cx } from "../../lib/cx.js";
import { ConfirmChange } from "./ConfirmChange.jsx";
import { hasOldKey, oldKeyNotice } from "./keyText.js";
import { useEndOldKey } from "./useKeys.js";

// Says until when the old key works after a rotation, with "End it now". Keep
// it on the page without an old key too, see ConfirmChange.
// plain: for on a key's tag, without the orange bar. hold: see useHold.
export function EndOldKey({ apiKey, now, disabled, plain = false, hold }) {
  const end = useEndOldKey();

  return (
    <ConfirmChange
      keyId={apiKey.id}
      hold={hold}
      isDone={!hasOldKey(apiKey, now)}
      doneText="The old key has stopped working."
      doneWords="the old key was ended"
      title="End the old key now?"
      description="If the app still uses the old key, its requests will be blocked. You can’t undo this."
      actionLabel="End old key"
      request={end}
      onConfirm={(options) => end.mutate(apiKey.id, options)}
    >
      {(open) => (
        <div
          className={cx(
            "flex flex-wrap items-center",
            plain
              ? "w-full gap-x-2"
              : "justify-between gap-x-5 gap-y-1 bg-accent px-5 py-2.5 font-medium text-on-accent",
          )}
        >
          <p>{oldKeyNotice(apiKey, now)}</p>
          <Button variant="link" disabled={disabled} onClick={open}>
            End it now
          </Button>
        </div>
      )}
    </ConfirmChange>
  );
}
