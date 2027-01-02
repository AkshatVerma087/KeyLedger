import { Card } from "../../components/ui/Card.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { StatusLabel } from "../../components/ui/StatusLabel.jsx";
import { cx } from "../../lib/cx.js";
import { formatDayAndTimeUtc } from "../../lib/dates.js";
import { isBlocked, resultText } from "./logText.js";

// Hidden behind the skeletons, so only their length matters.
const STAND_INS = Array.from({ length: 20 }, (_, id) => ({
  id,
  keyId: "",
  method: "GET",
  path: "/v1/read/weather",
  status: 200,
  latencyMs: 92,
  createdAt: "2026-12-31T19:52:00.000Z",
}));

const HEAD = "h-10 border-b border-line pr-5 font-normal last:pr-0";
const CELL =
  "min-[701px]:h-14.5 min-[701px]:border-b min-[701px]:border-line min-[701px]:pr-5 min-[701px]:last:pr-0";

/*
  The requests of all keys.
  logs:        leave it out while they load
  loading:     cover the rows with skeletons
  keyName(id): undefined while the names load

  On a phone each request takes two lines: key and result, then request and
  time. The code stays visible there too, because a 400 or a 502 also counts as
  accepted. The roles are needed because a table that is shown in another way
  is no longer a table for some screen readers.
*/
export function LogTable({ logs = STAND_INS, loading, keyName, now }) {
  const cover = (content, hidden = loading) => (
    <Skeleton loading={hidden}>{content}</Skeleton>
  );

  return (
    <Card aria-label="Requests" className="pt-5.5">
      <p className="pb-2 text-small text-muted min-[701px]:hidden">
        Times in UTC
      </p>
      <table
        role="table"
        className="block w-full border-separate border-spacing-0 text-left min-[701px]:table max-[860px]:text-small"
      >
        <thead
          role="rowgroup"
          className="sr-only text-small text-muted min-[701px]:not-sr-only min-[701px]:table-header-group"
        >
          <tr role="row">
            {["Time (UTC)", "Key", "Request", "Result"].map((name) => (
              <th key={name} role="columnheader" scope="col" className={HEAD}>
                {name}
              </th>
            ))}
            <th
              role="columnheader"
              scope="col"
              className={cx(HEAD, "text-right max-[860px]:pr-0 max-[700px]:hidden")}
            >
              Code
            </th>
            <th
              role="columnheader"
              scope="col"
              className={cx(HEAD, "text-right max-[860px]:hidden")}
            >
              Took
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup" className="block min-[701px]:table-row-group">
          {logs.map((log) => {
            const name = keyName(log.keyId);
            return (
              <tr
                key={log.id}
                role="row"
                // after: an empty item that ends the first line
                className="flex flex-wrap items-center gap-x-3 gap-y-0.5 border-b border-line py-3.5 after:order-2 after:basis-full after:content-[''] min-[701px]:table-row min-[701px]:after:content-none"
              >
                <td
                  role="cell"
                  className={cx(
                    CELL,
                    "order-4 ml-auto text-right whitespace-nowrap text-muted min-[701px]:text-left min-[701px]:text-text",
                  )}
                >
                  {cover(formatDayAndTimeUtc(new Date(log.createdAt), now))}
                </td>
                <td
                  role="cell"
                  className={cx(
                    CELL,
                    "order-1 min-w-0 flex-1 font-semibold wrap-anywhere",
                  )}
                >
                  {cover(
                    name ?? "Rahul’s travel app",
                    loading || name === undefined,
                  )}
                </td>
                <td
                  role="cell"
                  className={cx(
                    CELL,
                    "order-3 font-mono text-micro whitespace-nowrap min-[701px]:text-caption",
                  )}
                >
                  {cover(`${log.method} ${log.path}`)}
                </td>
                <td
                  role="cell"
                  className={cx(
                    CELL,
                    "order-1 text-right whitespace-nowrap min-[701px]:text-left min-[701px]:max-[860px]:whitespace-normal",
                  )}
                >
                  {cover(
                    <>
                      <StatusLabel attention={isBlocked(log.status)}>
                        {resultText(log.status)}
                      </StatusLabel>
                      <span className="ml-2 text-muted min-[701px]:hidden">
                        {log.status}
                      </span>
                    </>,
                  )}
                </td>
                <td
                  role="cell"
                  className={cx(
                    CELL,
                    "hidden text-right min-[701px]:table-cell max-[860px]:pr-0!",
                  )}
                >
                  {cover(log.status)}
                </td>
                <td
                  role="cell"
                  className={cx(
                    CELL,
                    "hidden text-right whitespace-nowrap min-[861px]:table-cell",
                  )}
                >
                  {cover(`${log.latencyMs.toLocaleString("en")} ms`)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
