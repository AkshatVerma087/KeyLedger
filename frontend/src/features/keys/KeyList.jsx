import { Link } from "react-router";
import { Card } from "../../components/ui/Card.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { StatusLabel } from "../../components/ui/StatusLabel.jsx";
import { cx } from "../../lib/cx.js";
import { keyState, lastUsedText, scopesText, statusText } from "./keyText.js";
import { RevokeKey } from "./RevokeKey.jsx";
import { useIsChangingKey } from "./useKeys.js";

// On a phone only the name, the status and the button fit.
const WIDE = "max-[860px]:hidden";
const CELL =
  "border-b border-line pr-3 text-left font-normal last:pr-0 min-[861px]:pr-5";

/*
  The same keys as in KeyRack, as a table.
  keys:    the ones to show, or stand-ins while they load
  loading: cover them with skeletons
  hold:    see useHold
*/
export function KeyList({ keys, loading, now, hold }) {
  const changing = useIsChangingKey();
  const cover = (content) => <Skeleton loading={loading}>{content}</Skeleton>;
  const head = cx(CELL, "h-10 text-small whitespace-nowrap text-muted");
  const cell = cx(CELL, "h-14.5 whitespace-nowrap");

  return (
    <Card aria-label="Keys" aria-hidden={loading || undefined}>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 max-[860px]:text-small">
          <thead>
            <tr>
              <th scope="col" className={head}>
                Key
              </th>
              <th scope="col" className={head}>
                Status
              </th>
              <th scope="col" className={cx(head, WIDE)}>
                Can
              </th>
              <th scope="col" className={cx(head, WIDE, "text-right")}>
                Limit a minute
              </th>
              <th scope="col" className={cx(head, WIDE, "text-right")}>
                Last used
              </th>
              <th scope="col" className={head}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {keys.map((key, index) => (
              <tr key={key.id ?? index}>
                {/* A long name wraps, so the status stays in view. */}
                <th
                  scope="row"
                  className={cx(CELL, "h-14.5 min-w-32 py-1.5 wrap-anywhere")}
                >
                  {cover(
                    loading ? (
                      key.name
                    ) : (
                      <Link
                        to={`/keys/${key.id}`}
                        className="inline-flex min-h-11 items-center font-semibold decoration-1 underline-offset-5 hover:underline focus-visible:-outline-offset-2"
                      >
                        {key.name}
                      </Link>
                    ),
                  )}
                </th>
                <td className={cell}>
                  {cover(
                    <StatusLabel
                      attention={
                        keyState(key, now) === "working" &&
                        Boolean(key.expiresAt)
                      }
                    >
                      {statusText(key, now)}
                    </StatusLabel>,
                  )}
                </td>
                <td className={cx(cell, WIDE)}>
                  {cover(scopesText(key.scopes))}
                </td>
                <td className={cx(cell, WIDE, "text-right")}>
                  {cover(key.limitPerMinute)}
                </td>
                <td className={cx(cell, WIDE, "text-right")}>
                  {cover(lastUsedText(key, now))}
                </td>
                <td className={cx(cell, "text-right")}>
                  <RevokeKey
                    apiKey={key}
                    now={now}
                    size="sm"
                    disabled={loading || changing}
                    hold={hold}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
