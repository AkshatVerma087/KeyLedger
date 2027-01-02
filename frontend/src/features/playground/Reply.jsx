import { Card } from "../../components/ui/Card.jsx";
import { StatusLabel } from "../../components/ui/StatusLabel.jsx";
import { cx } from "../../lib/cx.js";
import { isBlocked } from "../logs/logText.js";
import { Keyhole } from "./Keyhole.jsx";
import { explainReply } from "./sampleRequest.js";

const MOVES = `
  @keyframes reply-unlock {
    from { clip-path: circle(0 at 64% 44%); }
    to { clip-path: circle(130% at 64% 44%); }
  }
  @keyframes reply-bar { from { transform: scaleY(0); } }
`;

const SHOWN_BARS = 14;

/*
  The card with the last reply.

  replies:     every reply on this page, oldest first: see sendSample, with a
               number that counts the requests
  sending:     a request runs
  secondsLeft: until the key works again, 0 when it is not over its limit
*/
export function Reply({ replies, sending, secondsLeft }) {
  // Replies can arrive in another order than they were sent.
  const reply = replies.reduce(
    (last, next) => (last && last.number > next.number ? last : next),
    null,
  );
  // After the wait, the number left is no longer right.
  const showsLeft =
    reply?.limit !== undefined && (reply.status !== 429 || secondsLeft > 0);

  return (
    <Card
      aria-labelledby="reply-title"
      className="flex min-h-75 flex-col gap-5.5 min-[861px]:min-h-160"
    >
      <style>{MOVES}</style>
      <div className="flex items-center justify-between gap-4">
        <h2 id="reply-title">Reply</h2>
        <span className="text-muted">
          {showsLeft && `${reply.remaining} of ${reply.limit} left this minute`}
        </span>
      </div>
      {reply ? (
        <LastReply reply={reply} replies={replies} secondsLeft={secondsLeft} />
      ) : (
        <Keyhole opening={sending} />
      )}
      {/* In short: the whole reply would take minutes to read out. */}
      <p role="status" className="sr-only">
        {reply &&
          !sending &&
          `${reply.status} ${resultWord(reply.status)}, took ${reply.ms} ms`}
      </p>
    </Card>
  );
}

const resultWord = (status) => (isBlocked(status) ? "Blocked" : "Accepted");

function LastReply({ reply, replies, secondsLeft }) {
  const explanation = explainReply(reply);
  return (
    <div className="flex min-w-0 flex-1 animate-[reply-unlock_.8s_var(--ease-glide)] flex-col gap-5">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <span
          className="text-figure-lg font-wide"
          style={{ fontSize: "clamp(72px, 9vw, 128px)" }}
        >
          {reply.status}
        </span>
        <span className="pb-2.5">
          <span className="block text-button *:text-button">
            <StatusLabel attention={isBlocked(reply.status)}>
              {resultWord(reply.status)}
            </StatusLabel>
          </span>
          <span className="block text-muted">Took {reply.ms} ms</span>
        </span>
      </div>
      {reply.status === 429 && secondsLeft > 0 && (
        <p className="text-large">
          This key is over its limit. Try again in {secondsLeft}{" "}
          {secondsLeft === 1 ? "second" : "seconds"}.
        </p>
      )}
      {explanation && <p className="text-large">{explanation}</p>}
      <pre
        tabIndex={0}
        role="region"
        aria-label="Reply body"
        translate="no"
        className="dark overflow-x-auto p-5.5 font-mono text-caption leading-[1.7] focus-visible:-outline-offset-4"
      >
        {reply.body}
      </pre>
      <Bars replies={replies} />
    </div>
  );
}

// The last requests: the higher the bar, the longer it took.
function Bars({ replies }) {
  const blocked = replies.filter(({ status }) => isBlocked(status)).length;
  return (
    <div className="mt-auto">
      <div
        aria-hidden="true"
        className="flex h-21 items-end gap-1.5 border-b border-line"
      >
        {replies.slice(-SHOWN_BARS).map(({ number, status, ms }) => (
          <span
            key={number}
            className={cx(
              "max-w-11.5 flex-1 origin-bottom animate-[reply-bar_.45s_var(--ease-glide)]",
              "[clip-path:polygon(0_0,60%_0,100%_10px,100%_100%,0_100%)]",
              isBlocked(status) ? "bg-accent" : "bg-text",
            )}
            style={{
              height: isBlocked(status) ? 22 : 30 + Math.min(52, ms / 2),
            }}
          />
        ))}
      </div>
      <p className="mt-2 text-muted">
        {replies.length - blocked} accepted, {blocked} blocked
      </p>
    </div>
  );
}
