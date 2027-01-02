import { Button } from "../../components/ui/Button.jsx";
import { ConfirmChange } from "./ConfirmChange.jsx";
import { revokeWarning } from "./keyText.js";
import { useRevokeKey } from "./useKeys.js";

// The "Revoke" button and the dialog that asks first. Keep it on the page for
// a revoked key too, see ConfirmChange. size: of the button. hold: see useHold.
export function RevokeKey({ apiKey, now, disabled, size = "md", hold }) {
  const revoke = useRevokeKey();

  return (
    <ConfirmChange
      keyId={apiKey.id}
      hold={hold}
      isDone={apiKey.status === "revoked"}
      doneText="Key revoked. It can’t be used again."
      doneWords="the key was revoked"
      title="Revoke this key?"
      description={revokeWarning(apiKey, now)}
      actionLabel="Revoke key"
      request={revoke}
      onConfirm={(options) => revoke.mutate(apiKey.id, options)}
    >
      {(open) => (
        <Button
          variant="outline"
          size={size}
          label={`Revoke ${apiKey.name}`}
          disabled={disabled}
          onClick={open}
        >
          Revoke
        </Button>
      )}
    </ConfirmChange>
  );
}
