import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "../../components/ui/Button.jsx";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { ErrorText } from "../../components/ui/ErrorText.jsx";
import { ProgressButton } from "../../components/ui/ProgressButton.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { RESULT_UNKNOWN } from "../../lib/api.js";
import { focusPageHeading } from "../../lib/focus.js";
import { keyState } from "./keyText.js";
import { NewKeyDialog } from "./NewKeyDialog.jsx";
import {
  CANNOT_ROTATE,
  explainRotateError,
  newKeyText,
  oldKeyWarning,
  rotateQuestion,
} from "./rotateText.js";
import { useKeys, useRotateKey } from "./useKeys.js";

/*
  The "Rotate" button, the dialog that asks first, and the dialog with the new
  key. Keep it on the page when the key stops working: the button goes away, but
  a new key that is being shown must stay.
*/
export function RotateKey({ apiKey, now, disabled }) {
  const [asking, setAsking] = useState(false);
  const [rotated, setRotated] = useState(null); // for NewKeyDialog
  const rotate = useRotateKey();
  const { isError: listFailed } = useKeys();
  const showToast = useToast();
  const isWorking = keyState(apiKey, now) === "working";

  // A ref, because rotate.status changes a moment after the click. A second
  // request in that moment would stop the key the app uses.
  const running = useRef(false);

  const problem =
    rotate.error &&
    explainRotateError(rotate.error, {
      key: apiKey,
      sentPrefix: rotate.variables.prefix,
      listFailed,
      now,
    });

  // The key was revoked in another tab, or expired, and the list or the backend
  // says so. That closes the dialog.
  const isRefused =
    rotate.error?.code === "KEY_NOT_ACTIVE" ||
    (!isWorking && !rotate.isPending);
  const mustGiveUp = asking && isRefused;
  useEffect(() => {
    if (!mustGiveUp) return;
    setAsking(false);
    showToast(CANNOT_ROTATE);
    focusPageHeading(); // the button goes away
  }, [mustGiveUp, showToast]);

  function open() {
    // As long as nobody knows if the key was replaced, keep saying so.
    const stillUnknown = rotate.error?.code === RESULT_UNKNOWN && listFailed;
    if (!stillUnknown) rotate.reset();
    setAsking(true);
  }

  function submit() {
    if (running.current) return;
    running.current = true;
    rotate.mutate(apiKey, {
      onSuccess: ({ key, fullKey }) => {
        // Close this dialog first. Focus is then on the button, and the next
        // dialog gives it back to the button when it closes.
        flushSync(() => setAsking(false));
        setRotated({
          title: "Your new key is ready",
          text: newKeyText(key, new Date()),
          fullKey,
        });
        rotate.reset(); // it holds the full key too
      },
      // If the dialog was closed meanwhile, it opens again to show the error.
      onError: () => setAsking(true),
      onSettled: () => {
        running.current = false;
      },
    });
  }

  const warning = oldKeyWarning(apiKey, now);
  const canSubmit = problem?.canRetry ?? true;

  return (
    <>
      {isWorking && (
        <Button
          size="md"
          disabled={disabled}
          onClick={open}
          className="min-w-32.5"
        >
          Rotate
        </Button>
      )}
      <Dialog
        open={asking && !isRefused}
        // Cancel does not stop a request that already runs.
        onClose={() => setAsking(false)}
        title={problem?.title ?? "Replace this key?"}
        description={problem?.title ? undefined : rotateQuestion(apiKey, now)}
        locked={rotate.isPending}
        closeLabel={canSubmit ? "Cancel" : "Close"}
        action={
          canSubmit && (
            <ProgressButton status={rotate.status} onClick={submit}>
              Make new key
            </ProgressButton>
          )
        }
      >
        {warning && !problem?.title && (
          <p className="bg-accent px-4 py-3 text-on-accent">{warning}</p>
        )}
        <ErrorText className={warning && problem ? "mt-3" : undefined}>
          {problem?.text}
        </ErrorText>
      </Dialog>
      <NewKeyDialog
        newKey={rotated}
        pending={rotate.isPending}
        onDone={() => setRotated(null)}
      />
    </>
  );
}
