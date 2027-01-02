import { useEffect, useState } from "react";
import { Link } from "react-router";
import { KeyTag } from "../../components/ui/KeyTag.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { StatusLabel } from "../../components/ui/StatusLabel.jsx";
import { EndOldKey } from "./EndOldKey.jsx";
import {
  keyState,
  lastUsedText,
  NOT_USABLE,
  scopesText,
  statusText,
} from "./keyText.js";
import { RevokeKey } from "./RevokeKey.jsx";
import { RotateKey } from "./RotateKey.jsx";
import { useHold } from "./useHold.js";
import { useIsChangingKey } from "./useKeys.js";

// The cords of the tags, in px, in turn from the last tag to the first. With
// three keys they hang as in the design.
const CORDS = [24, 84, 44, 64];

const DROP_MS = 750;
const MOTION = `
  @keyframes key-sway {
    25% { transform: rotate(.9deg); }
    60% { transform: rotate(-.7deg); }
  }
  @keyframes key-drop {
    15% { transform: rotate(3deg); }
    100% { transform: translateY(460px) rotate(24deg); opacity: 0; }
  }
`;

/*
  The keys as paper tags on a rail.
  keys:    all keys, or stand-ins while they load
  shown:   the ones from keys to show
  loading: cover them with skeletons
  hold:    see useHold

  A tag is numbered from the end of all keys. New keys come in at the front, so
  the others keep their number, and with it their cord and their place on the
  page, also when a filter hides some. Only a new tag swings in. The first tags
  to load take over from the skeletons in the same way.
*/
export function KeyRack({ keys, shown, loading, now, hold }) {
  return (
    // The swinging tags must not make the page scroll sideways. The gutters are
    // inside, so the tags are not cut off.
    <div
      aria-hidden={loading || undefined}
      className="-mx-gutter overflow-x-clip px-gutter"
    >
      <style>{MOTION}</style>
      <ul className="flex flex-wrap gap-x-6 border-t-4 border-text pt-1">
        {shown.map((key) => {
          const number = keys.length - 1 - keys.indexOf(key);
          return (
            <HangingKey
              key={number}
              apiKey={key}
              cord={CORDS[number % CORDS.length]}
              loading={loading}
              now={now}
              hold={hold}
            />
          );
        })}
      </ul>
    </div>
  );
}

// True for a moment after the key was revoked: its tag falls off the rail, and
// then hangs there again in the dark.
function useIsDropping({ status }, loading) {
  const [lastStatus, setLastStatus] = useState(null);
  const [dropping, setDropping] = useState(false);

  // The status of a stand-in says nothing.
  const current = loading ? null : status;
  if (current !== lastStatus) {
    setLastStatus(current);
    if (lastStatus === "active" && current === "revoked") setDropping(true);
  }

  // A timer, because animationend does not come with reduced motion.
  useEffect(() => {
    if (!dropping) return;
    const timer = setTimeout(() => setDropping(false), DROP_MS);
    return () => clearTimeout(timer);
  }, [dropping]);

  return dropping;
}

function HangingKey({ apiKey, cord, loading, now, hold }) {
  const isWorking = keyState(apiKey, now) === "working";
  const changing = useIsChangingKey();
  const dropping = useIsDropping(apiKey, loading);
  useHold(hold, apiKey.id, dropping);

  const cover = (content) => <Skeleton loading={loading}>{content}</Skeleton>;
  const actions = {
    apiKey,
    now,
    hold,
    disabled: loading || changing,
  };

  return (
    <li
      className={`mb-8 max-w-100 min-w-0 flex-[1_1_280px] origin-top ${
        dropping
          ? "animate-[key-drop_.75s_cubic-bezier(.5,0,.9,.5)_forwards]"
          : "animate-settle"
      }`}
    >
      {/* Its own element: on the one above, the end of the sway would start
          the swing again. */}
      <div className="origin-top hover:animate-[key-sway_1.6s_ease-in-out]">
        <KeyTag
          tone={isWorking || dropping ? "light" : "dark"}
          cord={cord}
          // 44px high, to press it easily. The same while loading, so nothing
          // moves.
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
                <StatusLabel
                  attention={isWorking && Boolean(apiKey.expiresAt)}
                >
                  {statusText(apiKey, now)}
                </StatusLabel>,
              ),
            },
            { label: "Can", value: cover(scopesText(apiKey.scopes)) },
            { label: "Limit", value: cover(`${apiKey.limitPerMinute} a minute`) },
            { label: "Last used", value: cover(lastUsedText(apiKey, now)) },
          ]}
        >
          {/* Always here, also when they show nothing: see ConfirmChange. */}
          <EndOldKey {...actions} plain />
          {!isWorking && <p className="w-full text-muted">{NOT_USABLE}</p>}
          <RotateKey {...actions} small />
          <RevokeKey {...actions} size="sm" />
        </KeyTag>
      </div>
    </li>
  );
}
