import { useState } from "react";
import { Link } from "react-router";
import { Card } from "../../components/ui/Card.jsx";
import { SearchField } from "../../components/ui/SearchField.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { cx } from "../../lib/cx.js";
import {
  lastUsedText,
  matchesName,
  nothingFoundTitle,
  statusText,
} from "../keys/keyText.js";

// On a phone there is no room for the status and the last request.
const WIDE = "max-[860px]:hidden";

/*
  The keys with the most requests, busiest first.
  byKey:   from UsageDto, or stand-ins while it loads
  keys:    all keys, for their status; undefined while they load
  loading: cover everything with skeletons
*/
export function BusiestKeys({ byKey, keys, loading, now, className }) {
  const [search, setSearch] = useState("");
  const shown = byKey.filter(({ name }) => matchesName(name, search));
  const cover = (content, hidden = loading) => (
    <Skeleton loading={hidden}>{content}</Skeleton>
  );

  const head =
    "h-10 border-b border-line pr-3 text-small font-normal text-muted last:pr-0 min-[861px]:pr-5";
  const cell =
    "h-14.5 border-b border-line pr-3 font-normal last:pr-0 min-[861px]:pr-5";
  const right = "text-right whitespace-nowrap";

  return (
    <Card aria-labelledby="busy" className={className}>
      <div className="flex min-h-11.5 items-center justify-between gap-4">
        <h2 id="busy">Busiest keys</h2>
        <SearchField
          label="Search keys"
          placeholder="Search keys…"
          value={search}
          onChange={setSearch}
        />
      </div>
      <div className="min-h-53.5">
        <table className="w-full border-separate border-spacing-0 text-left max-[860px]:text-small">
          <thead>
            <tr>
              <th scope="col" className={cx(head, "w-[32%]")}>
                Key
              </th>
              <th scope="col" className={cx(head, "w-1/5", WIDE)}>
                Status
              </th>
              <th scope="col" className={cx(head, "w-[14%]", right)}>
                Requests
              </th>
              <th scope="col" className={cx(head, "w-[14%]", right)}>
                Blocked
              </th>
              <th scope="col" className={cx(head, "w-1/5", right, WIDE)}>
                Last accepted
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ keyId, name, total, blocked }) => {
              const key = keys?.find(({ id }) => id === keyId);
              const waiting = loading || !keys;
              return (
                <tr key={keyId}>
                  <th scope="row" className={cx(cell, "py-1.5 wrap-anywhere")}>
                    {cover(
                      loading ? (
                        name
                      ) : (
                        <Link
                          to={`/keys/${keyId}`}
                          className="inline-flex min-h-11 items-center font-semibold decoration-1 underline-offset-5 hover:underline"
                        >
                          {name}
                        </Link>
                      ),
                    )}
                  </th>
                  <td className={cx(cell, WIDE)}>
                    {cover(key ? statusText(key, now) : "Active", waiting)}
                  </td>
                  <td className={cx(cell, right)}>
                    {cover(total.toLocaleString("en"))}
                  </td>
                  <td className={cx(cell, right)}>
                    {cover(blocked.toLocaleString("en"))}
                  </td>
                  <td className={cx(cell, right, WIDE)}>
                    {cover(key ? lastUsedText(key, now) : "31 Dec, 19:52", waiting)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p role="status" className="my-5 wrap-anywhere empty:hidden">
          {!loading &&
            (byKey.length === 0
              ? "No key was used in these days."
              : shown.length === 0 && `${nothingFoundTitle(search)}.`)}
        </p>
      </div>
    </Card>
  );
}
