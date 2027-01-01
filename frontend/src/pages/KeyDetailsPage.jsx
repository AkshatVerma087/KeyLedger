import { useParams } from "react-router";
import { Button } from "../components/ui/Button.jsx";
import { EmptyState } from "../components/ui/EmptyState.jsx";
import { ErrorState } from "../components/ui/ErrorState.jsx";
import { Facts, Tag } from "../components/ui/KeyTag.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { StatusLabel } from "../components/ui/StatusLabel.jsx";
import { EndOldKey } from "../features/keys/EndOldKey.jsx";
import {
  keyState,
  NOT_USABLE,
  settingsFacts,
  statusText,
} from "../features/keys/keyText.js";
import { RevokeKey } from "../features/keys/RevokeKey.jsx";
import { RotateKey } from "../features/keys/RotateKey.jsx";
import { useIsChangingKey, useKeys } from "../features/keys/useKeys.js";
import { LatestRequests } from "../features/logs/LatestRequests.jsx";
import { KeyUsage } from "../features/usage/KeyUsage.jsx";
import { useLoadState } from "../lib/useLoadState.js";
import { useNow } from "../lib/useNow.js";
import { useTabTitle } from "../lib/useTabTitle.js";

// Hidden behind the skeletons, so only their length matters.
const STAND_IN = {
  name: "Rahul’s travel app",
  prefix: "al_live_Tcvu",
  scopes: ["read"],
  limitPerMinute: 60,
  status: "active",
  createdAt: "2026-12-01T12:00:00.000Z",
  lastUsedAt: "2026-12-31T19:52:00.000Z",
};

// There is no route for one key, so this finds it in the list of all keys.
export default function KeyDetailsPage() {
  const { id } = useParams();
  const query = useKeys();
  const { failed, lastError, retry } = useLoadState(query);
  const apiKey = query.data?.find((key) => key.id === id);

  // A saved list can be older than the key. Wait for the new list before
  // saying that the key does not exist.
  const missing = !apiKey && !failed && query.isFetchedAfterMount;
  const loading = !apiKey && !failed && !missing;

  useTabTitle(
    `${missing ? "Key not found" : (apiKey?.name ?? "Key details")} | APILedger`,
  );

  return (
    <div aria-busy={loading}>
      <p role="status" className="sr-only">
        {loading && "Loading the key"}
      </p>
      {failed ? (
        <ErrorState
          heading="h1"
          title="We couldn’t load this key"
          requestId={lastError.requestId}
          retrying={query.isFetching}
          onRetry={retry}
        />
      ) : missing ? (
        <EmptyState
          heading="h1"
          title="We couldn’t find this key"
          text="The address may be wrong, or the key belongs to another account."
          action={
            <Button variant="accent" to="/keys">
              See all keys
            </Button>
          }
        />
      ) : (
        <KeyDetails apiKey={apiKey ?? STAND_IN} loading={loading} />
      )}
    </div>
  );
}

function KeyDetails({ apiKey, loading }) {
  const now = useNow();
  const changing = useIsChangingKey();
  const isWorking = keyState(apiKey, now) === "working";
  const cover = (content) => <Skeleton loading={loading}>{content}</Skeleton>;

  return (
    <>
      <Button variant="link" to="/keys" className="-mt-4 mb-3">
        All keys
      </Button>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h1
            aria-label={loading ? "Key details" : undefined}
            className="text-[clamp(2.25rem,4.6vw,4rem)] font-[380] wrap-anywhere"
          >
            {cover(apiKey.name)}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 text-muted">
            <span translate="no" className="font-mono text-small">
              {cover(`${apiKey.prefix}…`)}
            </span>
            {cover(
              <StatusLabel attention={isWorking && Boolean(apiKey.expiresAt)}>
                {statusText(apiKey, now)}
              </StatusLabel>,
            )}
            {!isWorking && <span>{NOT_USABLE}</span>}
          </p>
        </div>
        {/* A revoked key has no buttons, and no empty line for them. */}
        <div className="flex gap-2.5 empty:hidden">
          <RotateKey apiKey={apiKey} now={now} disabled={loading || changing} />
          <RevokeKey apiKey={apiKey} now={now} disabled={loading || changing} />
        </div>
      </div>
      <div className="mt-10 -mb-2 empty:hidden">
        <EndOldKey apiKey={apiKey} now={now} disabled={loading || changing} />
      </div>
      <div className="mt-10 grid items-start gap-x-12 gap-y-8 reveal min-[861px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section aria-labelledby="settings">
          <Tag>
            <h2 id="settings" className="mb-3.5">
              Settings
            </h2>
            <Facts
              facts={settingsFacts(apiKey, now).map(({ label, value }) => ({
                label,
                value: cover(value),
              }))}
            />
          </Tag>
        </section>
        {/* Only for a key that exists. */}
        {!loading && (
          <div className="grid gap-16">
            <KeyUsage keyId={apiKey.id} now={now} />
            <LatestRequests keyId={apiKey.id} now={now} />
          </div>
        )}
      </div>
    </>
  );
}
