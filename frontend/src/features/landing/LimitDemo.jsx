import { useState } from "react";
import { cx } from "../../lib/cx.js";
import { useCountdown } from "../../lib/useCountdown.js";
import { DemoButton } from "./DemoButton.jsx";

const LIMIT = 12;
const WAIT_SECONDS = 5;

// A dot for each request. After the twelfth, the key has to wait.
export function LimitDemo() {
  const [used, setUsed] = useState(9);
  const wait = useCountdown();
  const isFull = wait.secondsLeft > 0;

  function send() {
    if (isFull) return;
    if (used < LIMIT) return setUsed(used + 1);
    // For after the wait. Until then every dot is orange.
    setUsed(0);
    wait.start(WAIT_SECONDS);
  }

  return (
    <section
      aria-labelledby="limit"
      className="grid grid-cols-1 items-center gap-x-[clamp(40px,7vw,104px)] gap-y-8 min-[901px]:grid-cols-2"
    >
      <div
        aria-hidden="true"
        className="landing-in grid grid-cols-6 gap-[clamp(10px,1.4vw,20px)]"
      >
        {Array.from({ length: LIMIT }, (_, index) => (
          <span
            key={index}
            className={cx(
              "aspect-square rounded-full transition-[background-color,scale] duration-search ease-landing",
              isFull
                ? "bg-accent"
                : index < used
                  ? "bg-text"
                  : "scale-55 bg-raised",
            )}
          />
        ))}
      </div>
      <div className="landing-in flex flex-col items-start gap-6">
        <h2 id="limit" className="text-landing-h2">
          Set a limit for each key
        </h2>
        <p className="max-w-110 text-lead text-pretty text-muted">
          One busy app can’t use up another app’s limit. Try it with a limit of{" "}
          {LIMIT}.
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <DemoButton onClick={send} className="w-45">
            {isFull ? "Blocked" : "Send a request"}
          </DemoButton>
          <span aria-live="polite">
            {isFull
              ? `Try again in ${wait.secondsLeft} s`
              : `${used} of ${LIMIT} used`}
          </span>
        </div>
      </div>
    </section>
  );
}
