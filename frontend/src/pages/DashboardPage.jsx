import { useState } from "react";
import { PageTitle } from "../components/layout/PageTitle.jsx";
import { ErrorState } from "../components/ui/ErrorState.jsx";
import { Tag } from "../components/ui/KeyTag.jsx";
import { Menu } from "../components/ui/Menu.jsx";
import { RefreshButton } from "../components/ui/RefreshButton.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { CreateKey } from "../features/keys/CreateKey.jsx";
import { expiringSoon } from "../features/keys/keyText.js";
import { NoKeys } from "../features/keys/NoKeys.jsx";
import { useKeys } from "../features/keys/useKeys.js";
import { NoRequests } from "../features/logs/NoRequests.jsx";
import { BusiestKeys } from "../features/usage/BusiestKeys.jsx";
import { DailyChart } from "../features/usage/DailyChart.jsx";
import {
  percentText,
  periodText,
  RANGES,
} from "../features/usage/usageText.js";
import { useUsage } from "../features/usage/useUsage.js";
import { formatLongDay } from "../lib/dates.js";
import { useCountUp } from "../lib/useCountUp.js";
import { useLoadState } from "../lib/useLoadState.js";
import { useNow } from "../lib/useNow.js";

// Hidden behind the skeletons, so only their length matters.
const STAND_IN = {
  byDay: Array.from({ length: 7 }, (_, index) => ({
    date: `2026-12-${25 + index}`,
    accepted: 1,
    blocked: 0,
  })),
  byKey: ["Rahul’s travel app", "Farming app", "Old test key"].map((name) => ({
    keyId: name,
    name,
    total: 1682,
    blocked: 82,
  })),
};

export default function DashboardPage() {
  const [days, setDays] = useState(7);
  const [creating, setCreating] = useState(false);
  const query = useUsage(days, { keepData: true });
  const { data: usage, isFetching, isPlaceholderData } = query;
  const { loading, failed, lastError, retry } = useLoadState(query);
  const keysQuery = useKeys();
  const keys = keysQuery.data;
  const now = useNow();

  // With an older request the page shows zeros: "yet" would not be true.
  const wasUsed = keys?.some((key) => key.lastUsedAt);
  const noRequests = usage?.total === 0 && keys && !wasUsed;

  return (
    <div
      className="grid grid-cols-1 gap-6"
      aria-busy={loading || isPlaceholderData}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <PageTitle>Dashboard</PageTitle>
          <p className="mt-1 min-h-6 text-muted">
            {!failed && (
              <Skeleton loading={loading}>
                {periodText((usage ?? STAND_IN).byDay)}
              </Skeleton>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2.5 max-[860px]:w-full max-[860px]:gap-2">
          <Menu
            label="Date range"
            options={RANGES}
            value={days}
            onChange={setDays}
            openWidth="100%"
            className="max-[860px]:w-36.5!"
          />
          <RefreshButton
            loading={isFetching}
            onClick={() => {
              query.refetch();
              keysQuery.refetch();
            }}
          />
          <CreateKey open={creating} onOpenChange={setCreating} />
        </div>
      </div>
      {/* In words too, because the icon does not turn with reduced motion. */}
      <p role="status" className="sr-only">
        {isFetching ? "Loading…" : "Up to date"}
      </p>
      {keys?.length === 0 ? (
        <NoKeys onCreate={() => setCreating(true)} />
      ) : failed ? (
        <ErrorState
          title="We couldn’t load your dashboard"
          requestId={lastError.requestId}
          retrying={isFetching}
          onRetry={retry}
        />
      ) : noRequests ? (
        <NoRequests />
      ) : (
        <Overview usage={usage} keys={keys} loading={loading} now={now} />
      )}
    </div>
  );
}

function Overview({ usage, keys, loading, now }) {
  const { byDay, byKey } = usage ?? STAND_IN;
  const expiring = keys ? expiringSoon(keys, now) : [];

  return (
    <div className="grid grid-cols-1 gap-12 reveal">
      <section
        aria-labelledby="daily"
        className="grid grid-cols-1 gap-8 py-[clamp(12px,2vw,28px)]"
      >
        <Figures usage={usage} loading={loading} />
        <DailyChart byDay={byDay} loading={loading} now={now} />
      </section>
      <div className="flex flex-wrap items-start gap-x-10 gap-y-8">
        <BusiestKeys
          byKey={byKey}
          keys={keys}
          loading={loading}
          now={now}
          className="min-w-0 flex-[2_1_540px] max-[640px]:basis-full"
        />
        {expiring.length > 0 && (
          <section
            aria-labelledby="attention"
            className="min-w-0 flex-[1_1_300px]"
          >
            <h2 id="attention" className="flex min-h-11.5 items-center">
              Needs attention
            </h2>
            <ul className="mt-3 grid gap-4">
              {expiring.map((key) => (
                <li key={key.id}>
                  <Tag size="sm">
                    <strong className="font-semibold wrap-anywhere">
                      {key.name} expires soon
                    </strong>
                    <p className="mt-1">
                      Its key stops working on{" "}
                      {formatLongDay(new Date(key.expiresAt), now)}. Create a
                      new one before then.
                    </p>
                  </Tag>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

// Another range counts from the old numbers to the new ones.
function Figures({ usage, loading }) {
  const total = useCountUp(usage?.total) ?? 2720;
  const blocked = useCountUp(usage?.blocked) ?? 254;
  const average = useCountUp(usage?.averageLatencyMs) ?? 77;
  const cover = (content) => <Skeleton loading={loading}>{content}</Skeleton>;

  return (
    <dl className="flex flex-wrap items-end gap-x-16 gap-y-6">
      <Figure
        label={
          <span className="text-large">
            {usage?.total === 1 ? "request" : "requests"} in the last{" "}
            {usage?.byDay.length ?? 7} days
          </span>
        }
        className="text-figure-lg"
      >
        {cover(total.toLocaleString("en"))}
      </Figure>
      <Figure
        label={
          <>
            blocked (
            {cover(usage ? percentText(usage.blocked, usage.total) : "9.3%")})
          </>
        }
        className="text-figure"
      >
        {cover(blocked.toLocaleString("en"))}
      </Figure>
      <Figure label="average response" className="text-figure">
        {cover(`${average.toLocaleString("en")} ms`)}
      </Figure>
    </dl>
  );
}

// The number is above its label.
function Figure({ label, className, children }) {
  return (
    <div className="flex flex-col-reverse gap-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className={`font-wide whitespace-nowrap ${className}`}>{children}</dd>
    </div>
  );
}
