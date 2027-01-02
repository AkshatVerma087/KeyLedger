import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { CANNOT_REACH_SERVER } from "../../lib/errorText.js";
import { wantsLessMotion } from "../../lib/reducedMotion.js";
import { useCountdown } from "../../lib/useCountdown.js";
import { UNLOCK_MS } from "./Keyhole.jsx";
import { sendSample } from "./sendSample.js";

// Between two of "Send 8 at once", so each bar can be seen to arrive.
const STEP_MS = 150;

const MAYBE_SAVED =
  "We don’t know if the report was saved. Check List reports before you try again.";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/*
  Sends requests and keeps the replies, in the state of this page only. The key
  is not kept here, and not in TanStack Query, which would save it with the
  request.
*/
export function usePlayground() {
  const queryClient = useQueryClient();
  const limit = useCountdown();
  const [replies, setReplies] = useState([]); // oldest first
  const [status, setStatus] = useState("idle"); // see ProgressButton
  const [problem, setProblem] = useState(null);
  const sent = useRef(0); // numbers the requests
  const newest = useRef(0); // the highest number with a reply
  const running = useRef(false);

  function show(reply, number) {
    setReplies((current) => [...current, { ...reply, number }]);
    // A slow reply to an older request says nothing about now.
    if (number < newest.current) return;
    newest.current = number;
    if (reply.status === 429) limit.start(reply.retryAfter ?? 60);
    else limit.stop();
  }

  async function sendOne(apiKey, request, leastMs) {
    sent.current += 1;
    const number = sent.current;
    const [reply] = await Promise.all([
      sendSample(apiKey, request),
      wait(leastMs),
    ]);
    if (reply) show(reply, number);
    return reply;
  }

  async function send(apiKey, request, times) {
    if (running.current) return;
    running.current = true;
    setStatus("pending");
    setProblem(null);

    // The key needs a moment to turn in the lock before the first reply.
    const leastMs = replies.length === 0 && !wantsLessMotion() ? UNLOCK_MS : 0;
    const requests = [];
    for (let count = 0; count < times; count += 1) {
      if (count > 0) await wait(STEP_MS);
      requests.push(sendOne(apiKey, request, leastMs));
    }
    const isAnswered = (await Promise.all(requests)).every(Boolean);

    running.current = false;
    setStatus(isAnswered ? "success" : "error");
    if (!isAnswered) {
      setProblem(request.method === "GET" ? CANNOT_REACH_SERVER : MAYBE_SAVED);
    }
    // The other pages load them again when they open.
    for (const name of ["logs", "usage", "keys"]) {
      queryClient.invalidateQueries({ queryKey: [name] });
    }
  }

  return {
    replies,
    status,
    problem,
    secondsLeft: limit.secondsLeft,
    send,
    clearProblem: () => setProblem(null),
    // Another key has a limit of its own.
    forgetLimit: limit.stop,
  };
}
