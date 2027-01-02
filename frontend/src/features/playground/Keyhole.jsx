import { cx } from "../../lib/cx.js";

const MOVES = `
  @keyframes keyhole-peek { to { transform: translateY(-480px); } }
  @keyframes keyhole-wait { 50% { transform: translateX(16px); } }
  @keyframes keyhole-turn {
    50% { transform: scaleY(.12); }
    100% { transform: scaleY(-1); }
  }
`;

// [text, strength]
const LINES = [
  ["200 Accepted", "strong"],
  ['"temperature": 18.4'],
  ['"windSpeed": 7.1'],
  ["GET /v1/read/weather"],
  ["429 Blocked", "accent"],
  ['"retryAfter": 59'],
  ["201 Accepted", "strong"],
  ['"location": "Delhi"'],
  ["POST /v1/write/reports"],
  ['"note": "Clear sky"'],
];
const LINE_HEIGHT = 48;

// How long the key needs to go in and turn.
export const UNLOCK_MS = 950;

/*
  Shown until the first reply: replies pass by behind a keyhole. While a request
  runs, the key goes in and turns. Place it at the bottom of a light Card.
*/
export function Keyhole({ opening }) {
  return (
    <div
      className="@container relative -mb-[calc(3px+clamp(20px,2.4vw,34px))] flex flex-1 items-end"
    >
      <svg
        viewBox="0 0 581 500"
        aria-hidden="true"
        className="block h-auto w-full"
      >
        <style>{MOVES}</style>
        <rect x="190" width="370" height="500" className="fill-text" />
        <g className="animate-[keyhole-peek_22s_linear_infinite] font-mono text-[25px]">
          {/* Twice, so the end runs into the start. */}
          {[...LINES, ...LINES].map(([text, strength], index) => (
            <text
              key={index}
              x="372"
              y={40 + index * LINE_HEIGHT}
              textAnchor="middle"
              className={cx(
                strength === "accent" ? "fill-accent" : "fill-bg",
                !strength && "opacity-62",
              )}
            >
              {text}
            </text>
          ))}
        </g>
        {/* The paper, with the keyhole cut out of it. */}
        <path
          fillRule="evenodd"
          d="M-2 -2H583V500H-2ZM300 304L236 500H508L444 304A150 150 0 1 0 300 304Z"
          className="fill-bg"
        />
        <g
          className={
            opening
              ? "translate-x-[150px] transition-[translate] duration-search ease-glide"
              : "animate-[keyhole-wait_3.6s_ease-in-out_infinite]"
          }
        >
          <g
            strokeWidth="22"
            className={cx(
              "origin-center fill-none stroke-accent [transform-box:fill-box]",
              opening &&
                "animate-[keyhole-turn_.45s_.5s_var(--ease-glide)_both]",
            )}
          >
            <circle cx="50" cy="172" r="38" />
            <path d="M88 172H208M150 172v40M184 172v30" />
          </g>
        </g>
      </svg>
      <p className="absolute bottom-[clamp(20px,2.4vw,34px)] left-0 w-[34cqw] font-wide text-[clamp(17px,4.9cqw,29px)] leading-[1.15] tracking-[-.03em]">
        Send a request to unlock the reply.
      </p>
    </div>
  );
}
