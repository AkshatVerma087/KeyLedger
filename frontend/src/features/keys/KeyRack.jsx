import { Link } from "react-router";
import { KeyTag } from "../../components/ui/KeyTag.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { StatusLabel } from "../../components/ui/StatusLabel.jsx";
import {
  keyState,
  lastUsedText,
  NOT_USABLE,
  scopesText,
  statusText,
} from "./keyText.js";

// The cords of the tags, in px, in turn from the last tag to the first. With
// three keys they hang as in the design.
const CORDS = [24, 84, 44, 64];

const SWAY = `
  @keyframes key-sway {
    25% { transform: rotate(.9deg); }
    60% { transform: rotate(-.7deg); }
  }
`;

/*
  The keys as paper tags on a rail.
  keys:    all keys, or stand-ins while they load
  shown:   the ones from keys to show
  loading: cover them with skeletons

  A tag is numbered from the end of all keys. New keys come in at the front, so
  the others keep their number, and with it their cord and their place on the
  page, also when a filter hides some. Only a new tag swings in. The first tags
  to load take over from the skeletons in the same way.
*/
export function KeyRack({ keys, shown, loading, now }) {
  return (
    // The swinging tags must not make the page scroll sideways. The gutters are
    // inside, so the tags are not cut off.
    <div
      aria-hidden={loading || undefined}
      className="-mx-gutter overflow-x-clip px-gutter"
    >
      <style>{SWAY}</style>
      <ul className="flex flex-wrap gap-x-6 border-t-4 border-text pt-1">
        {shown.map((key) => {
          const number = keys.length - 1 - keys.indexOf(key);
          return (
            <li
              key={number}
              className="mb-8 max-w-100 min-w-0 flex-[1_1_280px] origin-top animate-settle"
            >
              {/* Its own element: on the one above, the end of the sway would
                  start the swing again. */}
              <div className="origin-top hover:animate-[key-sway_1.6s_ease-in-out]">
                <HangingKey
                  apiKey={key}
                  cord={CORDS[number % CORDS.length]}
                  loading={loading}
                  now={now}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function HangingKey({ apiKey, cord, loading, now }) {
  const isWorking = keyState(apiKey, now) === "working";
  const cover = (content) => <Skeleton loading={loading}>{content}</Skeleton>;

  return (
    <KeyTag
      tone={isWorking ? "light" : "dark"}
      cord={cord}
      // 44px high, to press it easily. The same while loading, so nothing moves.
      name={
        <span className="-mb-1 flex min-h-11 items-center">
          {cover(
            loading ? (
              apiKey.name
            ) : (
              <Link
                to={`/keys/${apiKey.id}`}
                className="inline-flex min-h-11 items-center py-1 decoration-1 underline-offset-5 hover:underline"
              >
                {apiKey.name}
              </Link>
            ),
          )}
        </span>
      }
      prefix={cover(`${apiKey.prefix}…`)}
      facts={[
        {
          label: "Status",
          value: cover(
            <StatusLabel attention={isWorking && Boolean(apiKey.expiresAt)}>
              {statusText(apiKey, now)}
            </StatusLabel>,
          ),
        },
        { label: "Can", value: cover(scopesText(apiKey.scopes)) },
        { label: "Limit", value: cover(`${apiKey.limitPerMinute} a minute`) },
        { label: "Last used", value: cover(lastUsedText(apiKey, now)) },
      ]}
    >
      {!isWorking && <p className="text-muted">{NOT_USABLE}</p>}
    </KeyTag>
  );
}
