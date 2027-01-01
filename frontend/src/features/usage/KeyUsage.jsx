import { useRef, useState } from "react";
import { ErrorState } from "../../components/ui/ErrorState.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { useLoadState } from "../../lib/useLoadState.js";
import { RANGES, rangeText, usageOfKey } from "./usageText.js";
import { useUsage } from "./useUsage.js";

/*
  How many requests one key made, and how many were blocked. The API has no
  numbers per day for one key, so there is no chart.
*/
export function KeyUsage({ keyId, now }) {
  const [days, setDays] = useState(7);
  const heading = useRef(null);

  return (
    <section aria-labelledby="usage">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <h2 id="usage" ref={heading}>
          Requests
        </h2>
        <Tabs label="Days" options={RANGES} value={days} onChange={setDays} />
      </div>
      {/* The key starts again for another range, so an error of the last one
          does not stay. */}
      <Figures
        key={days}
        keyId={keyId}
        days={days}
        now={now}
        heading={heading}
      />
    </section>
  );
}

function Figures({ keyId, days, now, heading }) {
  const query = useUsage(days);
  const { loading, failed, lastError, retry } = useLoadState(query, heading);

  if (failed)
    return (
      <ErrorState
        compact
        heading="h3"
        title="We couldn’t load the numbers"
        requestId={lastError.requestId}
        retrying={query.isFetching}
        onRetry={retry}
      />
    );

  const { total, blocked } = loading
    ? { total: 1682, blocked: 82 } // hidden behind the skeletons
    : usageOfKey(query.data, keyId);

  return (
    <div aria-busy={loading}>
      <p role="status" className="sr-only">
        {loading && "Loading the numbers"}
      </p>
      <dl className="flex flex-wrap items-end gap-x-11 gap-y-4">
        <Figure
          label={total === 1 ? "request" : "requests"}
          value={total}
          loading={loading}
          className="text-[clamp(3rem,5.6vw,5rem)] leading-none font-[380] tracking-[-.045em]"
        />
        <Figure
          label="blocked"
          value={blocked}
          loading={loading}
          className="text-figure"
        />
      </dl>
      <p className="mt-6 border-t border-line pt-2.5 text-small text-muted">
        <Skeleton loading={loading}>
          {loading ? "26 Dec to 1 Jan, UTC" : rangeText(query.data.byDay, now)}
        </Skeleton>
      </p>
    </div>
  );
}

// The number is above its label.
function Figure({ label, value, loading, className }) {
  return (
    <div className="flex flex-col-reverse gap-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className={`font-wide ${className}`}>
        <Skeleton loading={loading}>{value.toLocaleString("en")}</Skeleton>
      </dd>
    </div>
  );
}
