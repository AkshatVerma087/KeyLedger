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

// The cords of the tags, in px, in turn.
const CORDS = [44, 84, 24, 64];

const SWAY = `
  @keyframes key-sway {
    25% { transform: rotate(.9deg); }
    60% { transform: rotate(-.7deg); }
  }
`;

// Hidden behind the skeletons, so only their length matters.
const STAND_INS = ["Rahul’s travel app", "Farming app", "Old test key"].map(
  (name) => ({
    name,
    prefix: "al_live_Tcvu",
    scopes: ["read"],
    limitPerMinute: 60,
    status: "active",
  }),
);

/*
  The keys as paper tags on a rail.
  keys: leave it out while they load

  A tag is numbered from the end of the list. New keys come in at the front, so
  the others keep their number, and with it their cord and their place on the
  page. Only the new tag swings in. The first tags to load take over from the
  skeletons in the same way.
*/
export function KeyRack({ keys, now }) {
  const loading = !keys;
  const shown = keys ?? STAND_INS;

  return (
    // The swinging tags must not make the page scroll sideways. The gutters are
    // inside, so the tags are not cut off.
    <div
      aria-hidden={loading || undefined}
      className="-mx-gutter overflow-x-clip px-gutter"
    >
      <style>{SWAY}</style>
      <ul className="flex flex-wrap gap-x-6 border-t-4 border-text pt-1">
        {shown.map((key, index) => {
          const number = shown.length - 1 - index;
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
      name={cover(
        loading ? (
          apiKey.name
        ) : (
          // The padding makes it 44px high to press without moving the text.
          <Link
            to={`/keys/${apiKey.id}`}
            className="-my-2.5 inline-block py-2.5 decoration-1 underline-offset-5 hover:underline"
          >
            {apiKey.name}
          </Link>
        ),
      )}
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
