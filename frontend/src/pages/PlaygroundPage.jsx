import { useEffect, useState } from "react";
import { PageTitle } from "../components/layout/PageTitle.jsx";
import {
  clearKeyToTry,
  getKeyToTry,
} from "../features/playground/keyToTry.js";
import { Reply } from "../features/playground/Reply.jsx";
import { RequestForm } from "../features/playground/RequestForm.jsx";
import { usePlayground } from "../features/playground/usePlayground.js";

export default function PlaygroundPage() {
  // From "Try it" in the dialog with a new key. After this page has it, the
  // copy for the way here goes.
  const [firstKey] = useState(getKeyToTry);
  useEffect(clearKeyToTry, []);

  const playground = usePlayground();

  return (
    <>
      <PageTitle>Playground</PageTitle>
      <p className="mt-1 mb-8 text-muted">
        Send a real request with one of your keys and see what comes back.
      </p>
      <div className="reveal grid grid-cols-1 items-start gap-x-12 gap-y-8 min-[861px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <RequestForm
          firstKey={firstKey}
          status={playground.status}
          problem={playground.problem}
          secondsLeft={playground.secondsLeft}
          onSend={playground.send}
          onChange={(field) => {
            playground.clearProblem();
            if (field === "apiKey") playground.forgetLimit();
          }}
        />
        <Reply
          replies={playground.replies}
          sending={playground.status === "pending"}
          secondsLeft={playground.secondsLeft}
        />
      </div>
    </>
  );
}
