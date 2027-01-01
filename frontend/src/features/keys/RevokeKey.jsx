import { useEffect, useRef, useState } from "react";
import { Button } from "../../components/ui/Button.jsx";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { ErrorText } from "../../components/ui/ErrorText.jsx";
import { ProgressButton } from "../../components/ui/ProgressButton.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { focusPageHeading } from "../../lib/focus.js";
import { explainRevokeError, revokeWarning } from "./keyText.js";
import { useRevokeKey } from "./useKeys.js";

/*
  The "Revoke" button and the dialog that asks first. Keep it on the page for a
  revoked key too: it shows nothing then, but it still has to say that it
  worked.

  It looks at the key and not at the answer. Without an answer the list is
  loaded again, and that can show that the key was revoked after all.
*/
export function RevokeKey({ apiKey, now, disabled }) {
  const [asking, setAsking] = useState(false);
  const revoke = useRevokeKey();
  const showToast = useToast();
  const isRevoked = apiKey.status === "revoked";

  // True from opening the dialog until the key is revoked or the user gives up.
  const waiting = useRef(false);

  useEffect(() => {
    if (!isRevoked || !waiting.current) return;
    waiting.current = false;
    showToast("Key revoked. It can’t be used again.");
    focusPageHeading(); // the button is gone
  }, [isRevoked, showToast]);

  function open() {
    waiting.current = true;
    revoke.reset();
    setAsking(true);
  }

  // Cancel does not stop a request that already runs.
  function close() {
    if (!revoke.isPending) waiting.current = false;
    setAsking(false);
  }

  function submit() {
    // If the dialog was closed meanwhile, it opens again to show the error.
    revoke.mutate(apiKey.id, { onError: () => setAsking(true) });
  }

  if (isRevoked) return null;
  return (
    <>
      <Button
        variant="outline"
        size="md"
        disabled={disabled || (revoke.isPending && !asking)}
        onClick={open}
      >
        Revoke
      </Button>
      <Dialog
        open={asking}
        onClose={close}
        title="Revoke this key?"
        description={revokeWarning(apiKey, now)}
        locked={revoke.isPending}
        action={
          <ProgressButton
            variant="accent"
            status={revoke.status}
            onClick={submit}
          >
            Revoke key
          </ProgressButton>
        }
      >
        <ErrorText>{revoke.error && explainRevokeError(revoke.error)}</ErrorText>
      </Dialog>
    </>
  );
}
