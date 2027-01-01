import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { CopyButton } from "../../components/ui/CopyButton.jsx";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { GrowPanel } from "../../components/ui/GrowPanel.jsx";
import { PlusIcon } from "../../components/ui/icons.jsx";
import { ProgressButton } from "../../components/ui/ProgressButton.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { TextField } from "../../components/ui/TextField.jsx";
import { Toggle } from "../../components/ui/Toggle.jsx";
import { checkNewKey, explainCreateError } from "./keyText.js";
import { useCreateKey } from "./useKeys.js";
import { useStayOnPage } from "./useStayOnPage.js";

const EMPTY_FORM = { name: "", read: true, write: false, limit: 60 };
const LIMITS = [30, 60, 120].map((limit) => ({
  value: limit,
  label: String(limit),
}));

/*
  The "Create key" button, the form it opens, and the dialog with the new key.

  The request and what was typed live here and not in the form, because the
  form can be closed while the request runs. The new key still shows then, and
  after an error the form opens again.
*/
export function CreateKey({ open, onOpenChange }) {
  const [values, setValues] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({}); // { name, form }
  const [created, setCreated] = useState(null); // { name, fullKey }
  const create = useCreateKey();
  const nameField = useRef(null);

  // A ref, because create.status changes a moment after the submit. A second
  // submit in that moment would make a second key.
  const running = useRef(false);

  useStayOnPage(
    create.isPending || created !== null,
    created ? "Copy your key, then choose Done" : "Your key is being made",
  );

  function startAgain() {
    setValues(EMPTY_FORM);
    setErrors({});
  }

  function changeOpen(next) {
    if (!next && !running.current) startAgain();
    onOpenChange(next);
  }

  function change(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors({});
  }

  function submit(event) {
    event.preventDefault();
    if (running.current) return;

    const details = {
      name: values.name.trim(),
      scopes: ["read", "write"].filter((scope) => values[scope]),
      limitPerMinute: values.limit,
    };
    const found = checkNewKey(details);
    setErrors(found);
    if (found.name) return nameField.current.focus();
    if (found.form) return;

    running.current = true;
    create.mutate(details, {
      onSuccess: ({ key, fullKey }) => {
        // Close the form first. Focus is then on the button, and the dialog
        // gives it back to the button when it closes.
        flushSync(() => {
          startAgain();
          onOpenChange(false);
        });
        setCreated({ name: key.name, fullKey });
        create.reset(); // it holds the full key too
      },
      onError: (error) => {
        const answer = explainCreateError(error);
        flushSync(() => {
          setErrors(answer);
          onOpenChange(true);
        });
        if (answer.name) nameField.current.focus();
      },
      onSettled: () => {
        running.current = false;
      },
    });
  }

  return (
    <>
      <GrowPanel
        label="Create key"
        icon={
          <PlusIcon className="transition-transform duration-press ease-spring group-hover:rotate-90" />
        }
        tone="accent"
        align="right"
        width={156}
        openWidth="min(372px, calc(100vw - 32px))"
        open={open}
        onOpenChange={changeOpen}
        title="Create a key"
        locked={create.isPending}
        // Always on the right, also on its own line on a phone. The form opens
        // to the left and would not fit otherwise.
        className="ml-auto"
      >
        <CreateKeyForm
          values={values}
          errors={errors}
          status={create.status}
          nameField={nameField}
          onChange={change}
          onSubmit={submit}
        />
      </GrowPanel>
      <Dialog
        open={created !== null}
        onClose={() => setCreated(null)}
        title={`${created?.name} is ready`}
        description="Copy the key now. You won’t see it again."
        locked
        closeLabel="Done"
        action={
          <CopyButton
            text={created?.fullKey}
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
          {created?.fullKey}
        </code>
      </Dialog>
    </>
  );
}

function CreateKeyForm({
  values,
  errors,
  status,
  nameField,
  onChange,
  onSubmit,
}) {
  return (
    <form onSubmit={onSubmit} className="grid gap-2">
      <TextField
        ref={nameField}
        label="App name"
        name="key-name"
        autoComplete="off"
        maxLength={50}
        value={values.name}
        onChange={(event) => onChange("name", event.target.value)}
        error={errors.name}
        data-autofocus
      />
      <Toggle
        label="Can read data"
        checked={values.read}
        onChange={(read) => onChange("read", read)}
      />
      <Toggle
        label="Can save data"
        checked={values.write}
        onChange={(write) => onChange("write", write)}
      />
      {/* Screen readers get these words from the label of Tabs. */}
      <p aria-hidden="true" className="mt-1 font-medium">
        Requests a minute
      </p>
      <Tabs
        label="Requests a minute"
        options={LIMITS}
        value={values.limit}
        onChange={(limit) => onChange("limit", limit)}
      />
      <p
        role="alert"
        className="min-h-5.5 text-small leading-5.5 wrap-anywhere text-error"
      >
        {errors.form}
      </p>
      <ProgressButton type="submit" status={status}>
        Create key
      </ProgressButton>
    </form>
  );
}
