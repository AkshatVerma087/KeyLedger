import { useState } from "react";
import { Button } from "../../components/ui/Button.jsx";
import { ErrorText } from "../../components/ui/ErrorText.jsx";
import { PlusIcon, RefreshIcon } from "../../components/ui/icons.jsx";
import { ProgressButton } from "../../components/ui/ProgressButton.jsx";
import { SearchField } from "../../components/ui/SearchField.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { TextField } from "../../components/ui/TextField.jsx";
import { Toggle } from "../../components/ui/Toggle.jsx";
import { Example, useFakeRequest } from "./Example.jsx";

const PERIODS = [
  { value: "day", label: "24 hours" },
  { value: "week", label: "7 days" },
  { value: "month", label: "30 days" },
];

const NAMES = { primary: "Primary", accent: "Accent", outline: "Outline" };

export function FormsDemo({ area }) {
  return (
    <>
      <Example title="Button">
        <Button>Primary</Button>
        <Button variant="accent">Accent</Button>
        <Button variant="accent" size="md">
          <PlusIcon />
          Accent, header size
        </Button>
        <Button variant="outline">Outline</Button>
        <Button variant="outline" size="md">
          Outline, in a form
        </Button>
        <Button variant="danger">Danger</Button>
        <Button variant="icon" label="Refresh">
          <RefreshIcon />
        </Button>
        <Button variant="link">Text link</Button>
        <Button variant="link" to="/dev/components">
          Link to a page
        </Button>
      </Example>

      <Example title="Button, disabled">
        {Object.entries(NAMES).map(([variant, name]) => (
          <Button key={variant} variant={variant} disabled>
            {name} off
          </Button>
        ))}
        <Button variant="danger" disabled>
          Danger off
        </Button>
        <Button variant="icon" label="Refresh off" disabled>
          <RefreshIcon />
        </Button>
        <Button variant="link" disabled>
          Text link off
        </Button>
      </Example>

      <Example title="ErrorText">
        <ErrorText>We can’t reach the server. Try again.</ErrorText>
      </Example>

      <ProgressButtonExample />
      <TextFieldExample />

      <Example title="Toggle">
        <ToggleExample />
      </Example>

      <Example title="Tabs">
        <TabsExample area={area} />
      </Example>

      <Example title="SearchField">
        <SearchExample />
      </Example>
    </>
  );
}

function ProgressButtonExample() {
  const fast = useFakeRequest(400);
  const slow = useFakeRequest(6000);
  const failing = useFakeRequest(1500, "error");

  return (
    <Example title="ProgressButton">
      <div className="grid w-full max-w-90 gap-4">
        <ProgressButton status={fast.status} onClick={fast.run}>
          Fast request
        </ProgressButton>
        <ProgressButton
          variant="accent"
          status={slow.status}
          onClick={slow.run}
        >
          Slow request
        </ProgressButton>
        <div>
          <ProgressButton status={failing.status} onClick={failing.run}>
            Request that fails
          </ProgressButton>
          <ErrorText className="mt-2 min-h-5.5">
            {failing.status === "error" && "That didn’t work. Try again."}
          </ErrorText>
        </div>
        <ProgressButton disabled>Disabled</ProgressButton>
      </div>
    </Example>
  );
}

function TextFieldExample() {
  const [showBoth, setShowBoth] = useState(false);

  return (
    <Example title="TextField">
      <div className="grid w-full max-w-90 gap-3">
        <TextField
          label="With a hint"
          hint="Up to 50 characters."
          placeholder="Weather app"
        />
        <TextField
          label="With an error"
          type="email"
          defaultValue="sam@"
          error="Enter a full email address."
        />
        <TextField
          label="Password"
          type="password"
          defaultValue="demo password"
          autoComplete="off"
          revealLabel="Show password"
        />
        <TextField
          label="Current password"
          type="password"
          defaultValue="demo one"
          autoComplete="off"
          revealed={showBoth}
        />
        <TextField
          label="New password"
          type="password"
          defaultValue="demo two"
          autoComplete="off"
          revealed={showBoth}
        />
        <Toggle
          label="Show both passwords"
          checked={showBoth}
          onChange={setShowBoth}
        />
      </div>
    </Example>
  );
}

function ToggleExample() {
  const [on, setOn] = useState(false);
  return (
    <div className="w-full max-w-90">
      <Toggle label="Email me about errors" checked={on} onChange={setOn} />
      <Toggle label="Disabled" checked disabled onChange={() => {}} />
    </div>
  );
}

function TabsExample({ area }) {
  const [period, setPeriod] = useState("week");
  const [code, setCode] = useState("curl");
  const panels = ["curl", "fetch"].map((value) => ({
    value,
    label: value,
    panelId: `${area}-${value}`,
  }));

  return (
    <>
      <Tabs
        label="Period"
        options={PERIODS}
        value={period}
        onChange={setPeriod}
      />
      <div>
        <Tabs
          label="Code example"
          options={panels}
          value={code}
          onChange={setCode}
        />
        {panels.map((panel) => (
          <div
            key={panel.value}
            id={panel.panelId}
            role="tabpanel"
            aria-label={panel.label}
            hidden={panel.value !== code}
            className="pt-3"
          >
            The {panel.label} panel
          </div>
        ))}
      </div>
    </>
  );
}

function SearchExample() {
  const [search, setSearch] = useState("");
  const [filled, setFilled] = useState("weather");
  return (
    <>
      <SearchField
        label="Search keys"
        placeholder="Key name"
        value={search}
        onChange={setSearch}
      />
      <SearchField
        label="Search that starts open"
        placeholder="Key name"
        value={filled}
        onChange={setFilled}
      />
    </>
  );
}
