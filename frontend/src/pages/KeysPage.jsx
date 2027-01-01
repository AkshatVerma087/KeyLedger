import { useState } from "react";
import { PageTitle } from "../components/layout/PageTitle.jsx";
import { Button } from "../components/ui/Button.jsx";
import { EmptyState } from "../components/ui/EmptyState.jsx";
import { ErrorState } from "../components/ui/ErrorState.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { CreateKey } from "../features/keys/CreateKey.jsx";
import { KeyRack } from "../features/keys/KeyRack.jsx";
import { countText } from "../features/keys/keyText.js";
import { useKeys } from "../features/keys/useKeys.js";
import { focusPageHeading } from "../lib/focus.js";
import { useNow } from "../lib/useNow.js";

export default function KeysPage() {
  const { data: keys, error, isFetching, refetch } = useKeys();
  const [creating, setCreating] = useState(false);
  const now = useNow();

  // A new try clears the error. Keep the last one, so the error screen stays
  // until the keys are there.
  const [lastError, setLastError] = useState(null);
  if (error && error !== lastError) setLastError(error);

  // If the keys are already on the page, a failed refresh does not hide them.
  const failed = !keys && lastError !== null;
  const loading = !keys && !failed;

  async function retry() {
    const { isSuccess } = await refetch();
    if (isSuccess) focusPageHeading(); // the retry button is gone
  }

  return (
    <div className="grid gap-7" aria-busy={loading}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <PageTitle>API Keys</PageTitle>
          <p className="mt-1 min-h-6 text-muted">
            {!failed && (
              <Skeleton loading={loading}>
                {keys ? countText(keys, now) : "2 working"}
              </Skeleton>
            )}
          </p>
        </div>
        <CreateKey open={creating} onOpenChange={setCreating} />
      </div>
      <p role="status" className="sr-only">
        {loading && "Loading your keys"}
      </p>
      {failed ? (
        <ErrorState
          title="We couldn’t load your keys"
          requestId={lastError.requestId}
          retrying={isFetching}
          onRetry={retry}
        />
      ) : keys?.length === 0 ? (
        <EmptyState
          title="No keys yet"
          text="Make one key for each app that uses your API."
          action={
            <Button variant="accent" onClick={() => setCreating(true)}>
              Create your first key
            </Button>
          }
          picture={<EmptyRail />}
        />
      ) : (
        <KeyRack keys={keys} now={now} />
      )}
    </div>
  );
}

// A rail with three cords and the outline of a tag.
function EmptyRail() {
  return (
    <div
      aria-hidden="true"
      className="relative h-60 border-t-4 border-text min-[861px]:h-67.5"
    >
      {["left-[16%]", "left-1/2", "left-[84%]"].map((place) => (
        <span
          key={place}
          className={`absolute top-0 h-16 w-[1.5px] -translate-x-1/2 bg-text opacity-55 ${place}`}
        />
      ))}
      <svg
        viewBox="0 0 220 190"
        className="absolute top-16 left-1/2 w-55 -translate-x-1/2 fill-none stroke-input stroke-[1.5] [stroke-dasharray:7_7]"
      >
        <path d="M26 1h168l25 25v163H1V26z" />
        <circle cx="110" cy="26" r="7" />
      </svg>
    </div>
  );
}
