import { useEffect, useRef, useState } from "react";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { ErrorText } from "../../components/ui/ErrorText.jsx";
import { ProgressButton } from "../../components/ui/ProgressButton.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { focusPageHeading } from "../../lib/focus.js";
import { explainChangeError } from "./keyText.js";
import { useHold } from "./useHold.js";

/*
  Asks before a change that can't be undone, sends it, and says that it worked.
  Only for a change that does no harm when it is sent twice.

  keyId, hold: see useHold
  isDone:      the key shows that the change was made
  doneText:    the toast, for example "Key revoked"
  doneWords:   the same for after "we don’t know if", "the key was revoked"
  title, description, actionLabel: the texts of the dialog
  request:     the mutation
  onConfirm(options): calls request.mutate with what it needs and the options
  children(open): what opens the dialog, such as a button

  Keep it on the page when isDone is true: it shows nothing then, but it still
  has to say that it worked. It looks at the key and not at the answer. Without
  an answer the list is loaded again, and that can show that it worked after
  all.
*/
export function ConfirmChange({
  keyId,
  hold,
  isDone,
  doneText,
  doneWords,
  title,
  description,
  actionLabel,
  request,
  onConfirm,
  children,
}) {
  const [asking, setAsking] = useState(false);
  const showToast = useToast();
  useHold(hold, keyId, asking || request.isPending);

  // True from opening the dialog until it is done or the user gives up.
  const waiting = useRef(false);

  useEffect(() => {
    if (!isDone) return;
    setAsking(false); // or it would be open when the children come back
    if (!waiting.current) return;
    waiting.current = false;
    showToast(doneText);
    focusPageHeading(); // the button is gone
  }, [isDone, doneText, showToast]);

  function open() {
    waiting.current = true;
    request.reset();
    setAsking(true);
  }

  // Cancel does not stop a request that already runs.
  function close() {
    if (!request.isPending) waiting.current = false;
    setAsking(false);
  }

  if (isDone) return null;
  return (
    <>
      {children(open)}
      <Dialog
        open={asking}
        onClose={close}
        title={title}
        description={description}
        locked={request.isPending}
        action={
          <ProgressButton
            variant="accent"
            status={request.status}
            // If the dialog was closed meanwhile, it opens again to show the
            // error.
            onClick={() => onConfirm({ onError: () => setAsking(true) })}
          >
            {actionLabel}
          </ProgressButton>
        }
      >
        <ErrorText>
          {request.error && explainChangeError(request.error, doneWords)}
        </ErrorText>
      </Dialog>
    </>
  );
}
