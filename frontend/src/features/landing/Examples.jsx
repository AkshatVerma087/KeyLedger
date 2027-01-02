// The sections of the landing page where nothing can be clicked.
import { cx } from "../../lib/cx.js";

// Large headings: here and at the end of the page.
export const BIG_HEADING =
  "text-[clamp(42px,7.4vw,110px)] leading-none font-[350] tracking-[-.045em]";

const SECTION = "py-[clamp(80px,10vw,152px)]";

const LEAK = [
  {
    time: "14:02:10",
    text: "Someone uses the leaked key",
    result: "Accepted",
  },
  { time: "14:02:14", text: "You press Revoke", isYou: true },
  { time: "14:02:15", text: "Someone uses the leaked key", result: "Blocked" },
  {
    time: "14:02:16",
    text: "Rahul’s travel app sends a request",
    result: "Accepted",
  },
];

export function LeakExample() {
  return (
    <section aria-labelledby="leak" className={SECTION}>
      <h2 id="leak" className={BIG_HEADING}>
        {"A leaked key stops. Nothing else does.".split(" ").map((word) => (
          <span key={word} className="landing-word">
            {word}{" "}
          </span>
        ))}
      </h2>
      <div className="mt-[clamp(40px,6vw,88px)] border-b border-line">
        {LEAK.map(({ time, text, result, isYou }, index) => (
          <div
            key={time}
            className={cx(
              "landing-in grid min-h-19.5 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-t px-4 py-3.5 text-[clamp(18px,1.7vw,23px)] min-[901px]:grid-cols-[150px_minmax(0,1fr)_auto] min-[901px]:gap-x-6 min-[901px]:gap-y-2 min-[901px]:px-6 min-[901px]:py-0",
              // No line above and below the light row.
              isYou || LEAK[index - 1]?.isYou
                ? "border-transparent"
                : "border-line",
              isYou && "light font-medium",
            )}
          >
            <span className="col-span-full font-mono text-caption font-normal text-muted min-[901px]:col-span-1 min-[901px]:text-body">
              {time}
            </span>
            <span>{text}</span>
            {result === "Blocked" ? (
              <span className="bg-accent px-3.5 py-1.25 text-button font-medium text-on-accent">
                {result}
              </span>
            ) : (
              <span>{result}</span>
            )}
          </div>
        ))}
      </div>
      <p className="mt-4 text-body text-muted">Example of one leak</p>
    </section>
  );
}

export function RotateExample() {
  return (
    <section aria-labelledby="rotate" className={SECTION}>
      <div className="landing-in grid grid-cols-1 items-end gap-x-[clamp(40px,7vw,104px)] gap-y-8 min-[901px]:grid-cols-2">
        <h2 id="rotate" className="text-landing-h2">
          Replace a key without breaking the app
        </h2>
        <p className="max-w-110 text-lead text-pretty text-muted">
          The new key works straight away. The old one keeps working for 24
          hours, so there’s time to update the app.
        </p>
      </div>
      <div className="mt-[clamp(36px,4.5vw,68px)] grid grid-cols-12 gap-y-2.5 overflow-clip text-body *:px-3.5 *:py-[clamp(18px,2vw,28px)] min-[901px]:text-large min-[901px]:*:px-6">
        <div className="col-span-8 bg-raised">Old key</div>
        <div className="light landing-slide col-start-5 col-end-13">
          New key
        </div>
        <div className="col-start-5 col-end-9 border-t-4 border-accent px-0! pt-3! pb-0!">
          Both work for 24 hours
        </div>
      </div>
    </section>
  );
}

const DAYS = [
  298, 314, 336, 264, 252, 339, 362, 358, 367, 336, 281, 263, 375, 394, 373,
  403, 381, 298, 286, 419, 437, 419, 448, 388, 337, 333, 451, 467, 483, 261,
];
const BUSIEST = Math.max(...DAYS);

export function ChartExample() {
  return (
    <section aria-labelledby="see">
      <h2 id="see" className="landing-in max-w-190 text-landing-h2">
        See who uses your API, and how much
      </h2>
      <div
        role="img"
        aria-label={`Chart of requests per day from 2 to 31 December. The busiest day is 30 December with ${BUSIEST}.`}
        className="landing-grow mt-[clamp(36px,5vw,72px)] flex h-[clamp(170px,20vw,270px)] items-end"
      >
        {DAYS.map((requests, index) => (
          <span key={index} className="flex h-full flex-1 items-end justify-center">
            <i
              style={{ height: `${(requests / BUSIEST) * 100}%` }}
              className={cx(
                "w-[62%] [clip-path:polygon(0_0,60%_0,100%_min(10px,1vw),100%_100%,0_100%)]",
                requests === BUSIEST ? "bg-accent" : "bg-text",
              )}
            />
          </span>
        ))}
      </div>
      <div className="mt-4.5 flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-line pt-3.5 text-body text-muted">
        <span>Requests per day, 2 to 31 December (sample data)</span>
        <span>Busiest day: {BUSIEST} on 30 December</span>
      </div>
    </section>
  );
}

const CODE_LINE =
  "block w-max min-w-full border-t border-line px-4 py-4 min-[901px]:px-6";

export function CodeExample() {
  return (
    <section aria-labelledby="code" className={SECTION}>
      <h2
        id="code"
        className="landing-in mb-[clamp(28px,3.4vw,52px)] text-landing-h2"
      >
        Apps add one line to each request
      </h2>
      <pre
        tabIndex={0}
        role="region"
        aria-label="Example request"
        translate="no"
        className="overflow-x-auto font-mono text-[clamp(15px,1.5vw,21px)] leading-normal"
      >
        <span className={CODE_LINE}>
          {'curl "https://api.example.com/v1/read/weather" \\'}
        </span>
        <span className={CODE_LINE}>{"  -G -d lat=28.61 -d lon=77.21 \\"}</span>
        <span className={cx(CODE_LINE, "light landing-wipe border-transparent")}>
          {'  -H "Authorization: Bearer al_live_Tcvu…"'}
        </span>
      </pre>
    </section>
  );
}
