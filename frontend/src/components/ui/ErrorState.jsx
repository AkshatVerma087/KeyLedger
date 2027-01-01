import { useState } from "react";
import { EmptyState } from "./EmptyState.jsx";
import { Tag } from "./KeyTag.jsx";
import { ProgressButton } from "./ProgressButton.jsx";

/*
  Takes the place of something that did not load.
  retrying:  true while the new try runs
  requestId: the request number from the API error, if there is one
  compact:   for a part of a page, such as a card
*/
export function ErrorState({
  title = "We couldn’t load this page",
  text = "Check your connection and try again.",
  requestId,
  retrying,
  onRetry,
  compact,
  heading,
}) {
  const [wasRetrying, setWasRetrying] = useState(retrying);
  const [failedAgain, setFailedAgain] = useState(false);

  // If the new try had worked, this would no longer be on the page.
  if (wasRetrying !== retrying) {
    setWasRetrying(retrying);
    if (!retrying) setFailedAgain(true);
  }

  return (
    <EmptyState
      compact={compact}
      heading={heading}
      title={title}
      text={
        failedAgain
          ? "It still isn’t loading. Wait a minute, then try again."
          : text
      }
      action={
        <ProgressButton
          status={retrying ? "pending" : "idle"}
          onClick={onRetry}
          className="max-w-60"
        >
          Try again
        </ProgressButton>
      }
      picture={
        requestId && (
          <Tag tone="accent" className="text-button">
            <p className="font-semibold">Something went wrong</p>
            <p>If you report it, include this number.</p>
            <p className="font-mono text-body wrap-anywhere">{requestId}</p>
          </Tag>
        )
      }
    />
  );
}
