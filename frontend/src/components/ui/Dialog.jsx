import { useId, useLayoutEffect, useRef } from "react";
import { cx } from "../../lib/cx.js";
import { focusQuietly, keepTabInside } from "../../lib/focus.js";
import { Button } from "./Button.jsx";
import { DialogToasts } from "./Toast.jsx";

/*
  A question or message on top of the page.

  title, description
  children      anything between the description and the buttons
  action        the other button, for example "Revoke key"
  closeLabel    the text of the close button
  closeIsMain   makes the close button the solid one on the right, for example
                "Done" next to "Copy key"
  locked        Escape and clicks outside no longer close it. Use it while a
                request runs or a new API key is shown. The close button always
                works.

  Focus starts on the title, stays inside, and goes back to the button that
  opened the dialog.
*/
export function Dialog({ open, ...props }) {
  return open ? <OpenDialog {...props} /> : null;
}

function OpenDialog({
  title,
  description,
  children,
  action,
  closeLabel = "Cancel",
  closeIsMain = false,
  locked = false,
  onClose,
}) {
  const dialog = useRef(null);
  const heading = useRef(null);
  const pressedOutside = useRef(false);
  const id = useId();

  // The browser's own modal dialog: it covers everything, and the page behind
  // it cannot be clicked, focused or read out.
  useLayoutEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element.showModal();
    focusQuietly(heading.current);
    return () => {
      element.close();
      focusQuietly(opener);
    };
  }, []);

  function onKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      if (!locked) onClose();
    } else {
      keepTabInside(event, dialog.current);
    }
  }

  // The browser asks to close, for example with the Back gesture on a phone.
  function onCancel(event) {
    event.preventDefault();
    if (!locked) onClose();
  }

  // The browser closed it without asking.
  function onNativeClose() {
    if (dialog.current?.open !== false) return;
    if (locked) dialog.current.showModal();
    else onClose();
  }

  const closeButton = (
    <Button
      variant={closeIsMain ? "primary" : "outline"}
      size="md"
      onClick={onClose}
    >
      {closeLabel}
    </Button>
  );

  return (
    <dialog
      ref={dialog}
      closedby={locked ? "none" : "closerequest"}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-text` : undefined}
      onKeyDown={onKeyDown}
      onCancel={onCancel}
      onClose={onNativeClose}
      // Both the press and the release must be outside. Selecting text and
      // letting go outside must not close it.
      onPointerDown={(event) => {
        pressedOutside.current = event.target === dialog.current;
      }}
      onClick={(event) => {
        const outside = event.target === dialog.current;
        if (outside && pressedOutside.current && !locked) onClose();
      }}
      className="dark m-0 grid size-full max-h-none max-w-none animate-fade-in place-items-center bg-bg/78 p-4 backdrop:bg-transparent"
    >
      <div className="light relative max-h-[calc(100dvh-32px)] w-full max-w-115 animate-dialog cut-corners overflow-auto overscroll-contain px-7 pt-14.5 pb-7 [--cut:var(--cut-card)]">
        <span
          aria-hidden="true"
          className="dark absolute top-5 left-1/2 size-4 -translate-x-1/2 rounded-full"
        />
        <h2
          id={`${id}-title`}
          ref={heading}
          tabIndex={-1}
          className="text-dialog wrap-anywhere"
        >
          {title}
        </h2>
        {description && (
          <p id={`${id}-text`} className="mt-3 text-muted">
            {description}
          </p>
        )}
        {children && <div className="mt-5.5">{children}</div>}
        <div
          className={cx(
            "mt-5.5 grid items-start gap-3",
            action && "grid-cols-2",
          )}
        >
          {!closeIsMain && closeButton}
          {action}
          {closeIsMain && closeButton}
        </div>
        <DialogToasts />
      </div>
    </dialog>
  );
}
