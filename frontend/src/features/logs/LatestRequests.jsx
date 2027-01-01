import { useRef } from "react";
import { Button } from "../../components/ui/Button.jsx";
import { Card } from "../../components/ui/Card.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { ErrorState } from "../../components/ui/ErrorState.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { StatusLabel } from "../../components/ui/StatusLabel.jsx";
import { formatDayAndTimeUtc } from "../../lib/dates.js";
import { useLoadState } from "../../lib/useLoadState.js";
import { isBlocked, resultText } from "./logText.js";
import { useLogs } from "./useLogs.js";

const ROWS = 5;

// Hidden behind the skeletons, so only their length matters.
const STAND_INS = Array.from({ length: ROWS }, (_, id) => ({
  id,
  path: "/v1/read/weather",
  status: 200,
  createdAt: "2026-12-31T19:52:00.000Z",
}));

// The newest requests of one key, with a link to all of them.
export function LatestRequests({ keyId, now }) {
  const heading = useRef(null);
  const query = useLogs({ keyId });
  const { loading, failed, lastError, retry } = useLoadState(query, heading);
  const logs = query.data?.logs.slice(0, ROWS) ?? STAND_INS;

  return (
    <Card aria-labelledby="latest" aria-busy={loading}>
      <div className="mb-1.5 flex min-h-12.5 flex-wrap items-center justify-between gap-x-4">
        <h2 id="latest" ref={heading}>
          Latest requests
        </h2>
        <Button variant="link" to={`/logs?keyId=${keyId}`}>
          See all logs
        </Button>
      </div>
      <p role="status" className="sr-only">
        {loading && "Loading the latest requests"}
      </p>
      {failed ? (
        <ErrorState
          compact
          heading="h3"
          title="We couldn’t load the requests"
          requestId={lastError.requestId}
          retrying={query.isFetching}
          onRetry={retry}
        />
      ) : logs.length === 0 ? (
        // Logs are kept for 30 days, so an older request can have been there.
        <EmptyState
          compact
          heading="h3"
          title="No requests in the last 30 days"
          text="When an app uses this key, its requests show up here."
        />
      ) : (
        <LogTable logs={logs} loading={loading} now={now} />
      )}
    </Card>
  );
}

/*
  In a narrow card each request takes two lines: route and code, then time and
  result. A result that does not fit next to the time goes below it. The roles are
  needed because a table that is shown in another way is no longer a table for
  some screen readers.
*/
function LogTable({ logs, loading, now }) {
  const cover = (content) => <Skeleton loading={loading}>{content}</Skeleton>;
  const head = "h-10 border-b border-line pr-4 text-left font-normal";
  const cell = "@lg:h-14.5 @lg:border-b @lg:border-line @lg:pr-4";

  return (
    <div className="@container">
      <table
        role="table"
        className="block w-full border-separate border-spacing-0 @lg:table"
      >
        <thead
          role="rowgroup"
          className="sr-only text-small text-muted @lg:not-sr-only @lg:table-header-group"
        >
          <tr role="row">
            <th role="columnheader" scope="col" className={head}>
              Time (UTC)
            </th>
            <th role="columnheader" scope="col" className={head}>
              Route
            </th>
            <th role="columnheader" scope="col" className={head}>
              Result
            </th>
            <th
              role="columnheader"
              scope="col"
              className="h-10 border-b border-line text-right font-normal"
            >
              Code
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup" className="block @lg:table-row-group">
          {logs.map((log) => (
            <tr
              key={log.id}
              role="row"
              className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line py-3.5 @lg:table-row"
            >
              <td
                role="cell"
                className={`order-3 grow text-small whitespace-nowrap text-muted @lg:text-body @lg:text-text ${cell}`}
              >
                {cover(formatDayAndTimeUtc(new Date(log.createdAt), now))}
                <span className="@lg:hidden"> UTC</span>
              </td>
              <td
                role="cell"
                className={`order-1 grow basis-[calc(100%-3rem)] font-mono text-caption wrap-anywhere ${cell}`}
              >
                {cover(log.path)}
              </td>
              <td role="cell" className={`order-4 ${cell}`}>
                {cover(
                  <StatusLabel attention={isBlocked(log.status)}>
                    {resultText(log.status)}
                  </StatusLabel>,
                )}
              </td>
              <td
                role="cell"
                className="order-2 text-right text-small text-muted @lg:h-14.5 @lg:border-b @lg:border-line @lg:text-body @lg:text-text"
              >
                {cover(log.status)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
