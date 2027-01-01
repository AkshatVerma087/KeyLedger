import { CopyButton } from "../../components/ui/CopyButton.jsx";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { useStayOnPage } from "./useStayOnPage.js";

/*
  Shows a new full key once, after a key was created or rotated. Until "Done"
  the dialog is locked and the page can't be left.

  newKey:  { title, text, fullKey }, or null while there is none
  pending: the key is being made. The page can't be left then either, because
           the answer with the key would be lost.

  Keep fullKey in the state of the component that asked for it and nowhere
  else, and clear it in onDone.
*/
export function NewKeyDialog({ newKey, pending, onDone }) {
  return (
    <>
      {(pending || newKey) && (
        <StayOnPage
          message={
            newKey
              ? "Copy your key, then choose Done"
              : "Your key is being made"
          }
        />
      )}
      <Dialog
        open={newKey !== null}
        onClose={onDone}
        title={newKey?.title}
        description={newKey?.text}
        locked
        closeLabel="Done"
        action={
          <CopyButton
            text={newKey?.fullKey}
            label="Copy key"
            variant="primary"
            size="md"
          />
        }
      >
        <code
          translate="no"
          className="dark block px-4 py-4.5 font-mono text-small break-all select-all"
        >
          {newKey?.fullKey}
        </code>
      </Dialog>
    </>
  );
}

// Only on the page while it is needed: the router can use just one blocker at
// a time, and a page can have more than one NewKeyDialog.
function StayOnPage({ message }) {
  useStayOnPage(true, message);
  return null;
}
