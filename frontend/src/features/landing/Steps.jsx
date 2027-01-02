import { useRef, useState } from "react";
import { Toggle } from "../../components/ui/Toggle.jsx";
import { cx } from "../../lib/cx.js";
import { focusQuietly } from "../../lib/focus.js";
import { DemoButton } from "./DemoButton.jsx";

const STEPS = [
  {
    name: "Create",
    text: "Choose what the app can do.",
    title: "Say what the app can do, and how often.",
  },
  {
    name: "Share",
    text: "Send the key to the app’s developer.",
    title: "Copy the key and send it. We show it once.",
  },
  {
    name: "Track",
    text: "See how much each app uses.",
    title: "Watch each app’s requests come in.",
  },
];

const USAGE = [
  { name: "Rahul’s travel app", requests: 1682 },
  { name: "Priya’s farming app", requests: 880 },
  { name: "Old test key", requests: 158 },
];

export function Steps() {
  const [step, setStep] = useState(0);
  const [access, setAccess] = useState({ read: true, write: true });
  const buttons = useRef([]);

  return (
    <section aria-labelledby="how" className="pt-[clamp(56px,7vw,104px)]">
      <h2
        id="how"
        className="landing-in mb-[clamp(28px,3.4vw,52px)] text-landing-h2"
      >
        Your first key in three steps
      </h2>
      <div className="relative grid grid-cols-1 border-t border-line min-[901px]:grid-cols-3">
        {/* The light part behind the chosen step. It glides down on a phone and
            to the right on a wide screen. */}
        <span
          aria-hidden="true"
          style={{ "--at": `${step * 100}%` }}
          className="light absolute top-0 left-0 h-1/3 w-full translate-y-(--at) transition-[translate] duration-chart ease-landing min-[901px]:h-full min-[901px]:w-[33.3334%] min-[901px]:translate-x-(--at) min-[901px]:translate-y-0"
        />
        {STEPS.map(({ name, text }, index) => {
          const on = index === step;
          return (
            <button
              key={name}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              type="button"
              aria-pressed={on}
              onClick={() => setStep(index)}
              className={cx(
                "relative flex min-h-28 flex-col justify-between gap-2 p-6 text-left text-button leading-[1.45] transition-colors duration-color focus-visible:-outline-offset-4 min-[901px]:min-h-47.5 min-[901px]:gap-9",
                on && "light bg-transparent",
              )}
            >
              <span className="font-wide text-[clamp(28px,4.3vw,62px)] leading-none font-[350] tracking-[-.045em]">
                {name}
              </span>
              <span className="text-muted transition-colors duration-color">
                {text}
              </span>
            </button>
          );
        })}
      </div>

      <div className="light relative -mt-px grid min-h-93 grid-cols-1 items-center gap-x-[clamp(40px,7vw,104px)] gap-y-8 p-[clamp(24px,4vw,56px)] [clip-path:polygon(0_0,100%_0,100%_calc(100%-var(--cut-landing-panel)),calc(100%-var(--cut-landing-panel))_100%,0_100%)] min-[901px]:grid-cols-2">
        <h3
          key={`title-${step}`}
          className="landing-swap min-w-0 text-landing-step text-wrap"
        >
          {STEPS[step].title}
        </h3>
        <div key={`panel-${step}`} className="landing-swap min-w-0">
          {step === 0 && (
            <Create
              access={access}
              onChange={setAccess}
              onCreate={() => {
                setStep(1);
                // This button goes away with its step.
                focusQuietly(buttons.current[1]);
              }}
            />
          )}
          {step === 1 && <Share />}
          {step === 2 && <Track />}
        </div>
      </div>
    </section>
  );
}

const ROW =
  "flex min-h-15.5 items-center justify-between gap-4 border-t border-line";

function Create({ access, onChange, onCreate }) {
  return (
    <>
      <p className="flex min-h-15.5 items-center font-medium">
        Priya’s farming app
      </p>
      <Toggle
        label="Can read data"
        checked={access.read}
        onChange={(read) => onChange({ ...access, read })}
        className={ROW}
      />
      <Toggle
        label="Can save data"
        checked={access.write}
        onChange={(write) => onChange({ ...access, write })}
        className={ROW}
      />
      <p className={cx(ROW, "mb-3.5")}>
        <span>Limit</span>
        <span>120 requests a minute</span>
      </p>
      <DemoButton busy solid onClick={onCreate}>
        Create key
      </DemoButton>
    </>
  );
}

function Share() {
  return (
    <>
      <p className="mb-3.5">Your key is ready</p>
      <p
        translate="no"
        className="dark px-6 py-6.5 font-mono wrap-anywhere"
      >
        al_live_m8Qz••••••••••••
      </p>
    </>
  );
}

function Track() {
  const most = Math.max(...USAGE.map(({ requests }) => requests));
  return (
    <>
      <p className="mb-2 text-muted">Requests, last 7 days (sample data)</p>
      {USAGE.map(({ name, requests }) => (
        <div key={name} className="py-3">
          <p className="flex justify-between gap-4">
            <span>{name}</span>
            <span className="font-medium">
              {requests.toLocaleString("en-US")}
            </span>
          </p>
          <div
            aria-hidden="true"
            className="mt-2 h-2.5 bg-text"
            style={{ width: `${(requests / most) * 100}%` }}
          />
        </div>
      ))}
    </>
  );
}
