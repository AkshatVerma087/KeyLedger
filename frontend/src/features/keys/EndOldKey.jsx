import { Button } from "../../components/ui/Button.jsx";
import { ConfirmChange } from "./ConfirmChange.jsx";
import { hasOldKey, oldKeyNotice } from "./keyText.js";
import { useEndOldKey } from "./useKeys.js";

// Says until when the old key works after a rotation, with "End it now". Keep
// it on the page without an old key too, see ConfirmChange.
export function EndOldKey({ apiKey, now, disabled }) {
  const end = useEndOldKey();

  return (
    <ConfirmChange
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
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 bg-accent px-5 py-2.5 font-medium text-on-accent">
          <p>{oldKeyNotice(apiKey, now)}</p>
          <Button variant="link" disabled={disabled} onClick={open}>
            End it now
          </Button>
        </div>
      )}
    </ConfirmChange>
  );
}
