import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "../../components/ui/Button.jsx";
import { ProgressButton } from "../../components/ui/ProgressButton.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { TextField } from "../../components/ui/TextField.jsx";
import { Toggle } from "../../components/ui/Toggle.jsx";
import {
  buildRequest,
  findMistake,
  FIRST_VALUES,
  LIST,
  REQUESTS,
  SAVE,
  WEATHER,
} from "./sampleRequest.js";

const MANY = 8;
const KINDS = Object.entries(REQUESTS).map(([value, { label }]) => ({
  value,
  label,
}));

/*
  The left side of the Playground.

  status:      for ProgressButton
  problem:     why there is no reply, if so
  secondsLeft: until the key works again, 0 when it is not over its limit
  onSend(apiKey, request, times), onChange(field)
*/
export function RequestForm({
  firstKey,
  status,
  problem,
  secondsLeft,
  onSend,
  onChange,
}) {
  const [apiKey, setApiKey] = useState(firstKey);
  const [shown, setShown] = useState(false);
  const [kind, setKind] = useState(WEATHER);
  const [values, setValues] = useState(FIRST_VALUES);
  const [mistake, setMistake] = useState(null); // { field, text }
  const form = useRef(null);
  const errorId = useId();
  const isSending = status === "pending";
  const isWaiting = secondsLeft > 0;

  function change(field, setValue) {
    setMistake(null);
    setValue();
    onChange(field);
  }

  function send(times) {
    if (isSending) return;
    const found = findMistake(kind, apiKey, values);
    flushSync(() => setMistake(found));
    if (found) return form.current.elements[found.field].focus();
    onSend(apiKey.trim(), buildRequest(kind, values), times);
  }

  const field = (name) => ({
    name,
    value: values[name],
    onChange: (event) =>
      change(name, () => setValues({ ...values, [name]: event.target.value })),
    error: mistake?.field === name,
    errorId,
    autoComplete: "off",
  });

  const { method, path } = REQUESTS[kind];

  return (
    <form
      ref={form}
      aria-label="Request"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isWaiting) send(1);
      }}
      className="flex min-w-0 flex-col gap-4.5"
    >
      <TextField
        label="API key"
        name="apiKey"
        type="password"
        revealed={shown}
        autoComplete="off"
        hint="We never save it. It’s gone when you leave this page."
        value={apiKey}
        onChange={(event) =>
          change("apiKey", () => setApiKey(event.target.value))
        }
        error={mistake?.field === "apiKey"}
        errorId={errorId}
        className="[&_input]:font-mono"
      />
      <Toggle label="Show key" checked={shown} onChange={setShown} />
      <Tabs
        label="Request type"
        options={KINDS}
        value={kind}
        onChange={(next) => change("kind", () => setKind(next))}
        className="text-small"
      />
      <p translate="no" className="font-mono text-caption text-muted">
        {method} {path}
      </p>

      {kind === WEATHER && (
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Latitude" inputMode="decimal" {...field("lat")} />
          <TextField label="Longitude" inputMode="decimal" {...field("lon")} />
        </div>
      )}
      {kind === SAVE && (
        <div className="grid gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Place" maxLength={100} {...field("location")} />
            <TextField
              label="Temperature (°C)"
              inputMode="decimal"
              {...field("temperature")}
            />
          </div>
          <TextField
            label="Note (optional)"
            maxLength={500}
            {...field("note")}
          />
        </div>
      )}
      {kind === LIST && (
        <p>Returns your 20 latest reports. Nothing to fill in.</p>
      )}

      <p
        id={errorId}
        role="alert"
        className="min-h-5.5 text-small leading-5.5 text-error"
      >
        {mistake?.text ?? problem}
      </p>
      <ProgressButton
        type="submit"
        variant="accent"
        status={status}
        disabled={isWaiting}
      >
        {isWaiting ? `Try again in ${secondsLeft} s` : "Send request"}
      </ProgressButton>
      {/* Not for Save report: it would save 8 reports. */}
      {kind !== SAVE && (
        <Button
          variant="outline"
          size="md"
          disabled={isSending || isWaiting}
          onClick={() => send(MANY)}
        >
          Send {MANY} at once
        </Button>
      )}
    </form>
  );
}
