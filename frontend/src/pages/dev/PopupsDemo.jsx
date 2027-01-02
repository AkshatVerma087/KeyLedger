import { useState } from "react";
import { Button } from "../../components/ui/Button.jsx";
import { CopyButton } from "../../components/ui/CopyButton.jsx";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { GrowPanel } from "../../components/ui/GrowPanel.jsx";
import { PlusIcon } from "../../components/ui/icons.jsx";
import { Menu } from "../../components/ui/Menu.jsx";
import { ProgressButton } from "../../components/ui/ProgressButton.jsx";
import { TextField } from "../../components/ui/TextField.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { Example, useFakeRequest } from "./Example.jsx";

const SHOWN = [
  { value: "all", label: "All keys" },
  { value: "active", label: "Active", chosenLabel: "Active keys" },
  { value: "revoked", label: "Revoked" },
];

const SECRET = "demo_only_3fKq9ZtLw2Xb7Rm4Vh8Yc6Np1Sd5Gj0";

const Secret = () => (
  <code className="block bg-raised p-4 font-mono break-all select-all">
    {SECRET}
  </code>
);

export function PopupsDemo() {
  const showToast = useToast();
  return (
    <>
      <Example title="Menu">
        <MenuExample />
      </Example>

      <Example title="GrowPanel">
        <PanelExample />
        <LockedPanelExample />
      </Example>

      <Example title="Dialog">
        <DialogExample />
        <BusyDialogExample />
        <LockedDialogExample />
      </Example>

      <Example title="Toast">
        <Button variant="outline" onClick={() => showToast("Key revoked")}>
          Show a toast
        </Button>
      </Example>

      <Example title="CopyButton">
        <CopyButton text="Copied from the demo page" />
        <CopyButton text={SECRET} label="Copy key" variant="primary" />
      </Example>
    </>
  );
}

function MenuExample() {
  const [left, setLeft] = useState("all");
  const [right, setRight] = useState("active");
  return (
    <div className="flex w-full justify-between gap-4">
      <Menu label="Show" options={SHOWN} value={left} onChange={setLeft} />
      <Menu
        label="Show, right side"
        align="right"
        options={SHOWN}
        value={right}
        onChange={setRight}
      />
    </div>
  );
}

function PanelExample() {
  const [open, setOpen] = useState(false);
  return (
    <GrowPanel
      label="Open form"
      icon={<PlusIcon />}
      tone="accent"
      width={156}
      openWidth="min(372px, calc(100vw - 32px))"
      open={open}
      onOpenChange={setOpen}
      title="A short form"
    >
      <TextField label="Name" hint="Any name." data-autofocus />
      <Button className="mt-3 w-full" onClick={() => setOpen(false)}>
        Save
      </Button>
    </GrowPanel>
  );
}

function LockedPanelExample() {
  const [open, setOpen] = useState(false);
  return (
    <GrowPanel
      label="Locked panel"
      width={156}
      openWidth="min(372px, calc(100vw - 32px))"
      open={open}
      onOpenChange={setOpen}
      title="Copy your key now"
      locked
    >
      <p className="mb-4 text-muted">
        It can’t be shown again. Escape and clicks outside do nothing here.
      </p>
      <Secret />
      <CopyButton
        text={SECRET}
        label="Copy key"
        size="md"
        className="mt-4 w-full"
      />
    </GrowPanel>
  );
}

function DialogExample() {
  const [open, setOpen] = useState(false);
  const showToast = useToast();
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open dialog
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Revoke this key?"
        description="Apps that use it stop working at once."
        action={
          <Button
            variant="accent"
            size="md"
            onClick={() => showToast("Shown inside the dialog")}
          >
            Show a toast
          </Button>
        }
      />
    </>
  );
}

// Locked only while the request runs.
function BusyDialogExample() {
  const [open, setOpen] = useState(false);
  const request = useFakeRequest(3000, "error");
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Dialog with a request
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Rotate this key?"
        description="While this runs, only Cancel closes the dialog."
        locked={request.status === "pending"}
        action={
          <ProgressButton
            variant="accent"
            status={request.status}
            onClick={request.run}
          >
            Rotate key
          </ProgressButton>
        }
      >
        {request.status === "error" && (
          <p role="alert" className="text-error">
            That didn’t work. Try again.
          </p>
        )}
      </Dialog>
    </>
  );
}

function LockedDialogExample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Locked dialog
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Copy your new key"
        description="It can’t be shown again. Escape and clicks outside do nothing here."
        locked
        closeLabel="Done"
        closeLast
        action={<CopyButton text={SECRET} label="Copy key" size="md" />}
      >
        <Secret />
      </Dialog>
    </>
  );
}
