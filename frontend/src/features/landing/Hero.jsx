import { useEffect, useRef, useState } from "react";
import { cx } from "../../lib/cx.js";
import { wantsLessMotion } from "../../lib/reducedMotion.js";
import { DemoButton } from "./DemoButton.jsx";
import { DotKeys } from "./DotKeys.jsx";
import { CreateFirstKey } from "./LandingLinks.jsx";

const TITLE = ["Give each app", "its own key", "to your API"];
// Without a click, the old key is revoked after this time.
const AUTO_REVOKE_MS = 5500;

export function Hero() {
  return (
    <section className="grid grid-cols-1 items-end gap-5 pt-[clamp(24px,3vw,44px)] pb-[clamp(48px,5vw,76px)] min-[901px]:grid-cols-[minmax(0,13fr)_minmax(0,12fr)] min-[901px]:gap-10">
      <div>
        <h1 className="text-landing-h1">
          {TITLE.map((line) => (
            // Each line rises out of its own box. The padding leaves room for
            // the g and the y.
            <span
              key={line}
              className="landing-line -mb-[.16em] block overflow-hidden pb-[.16em]"
            >
              <span className="block">{line} </span>
            </span>
          ))}
        </h1>
        <div className="landing-soft mt-[clamp(24px,3vw,44px)] flex flex-col items-start gap-7">
          <p className="max-w-100 text-lead leading-[1.45] text-pretty text-muted">
            If one key leaks, turn it off. Every other app keeps working.
          </p>
          <CreateFirstKey />
        </div>
      </div>
      <KeysDemo />
    </section>
  );
}

// Three keys, one for each app. Revoking the old one does not touch the others.
function KeysDemo() {
  const [playing, setPlaying] = useState(() => !wantsLessMotion());
  const [revoked, setRevoked] = useState(false);
  const revokeButton = useRef(null);
  const auto = useRef(null);
  const stopAuto = () => clearTimeout(auto.current);

  useEffect(() => {
    if (wantsLessMotion()) return;
    auto.current = setTimeout(
      () => revokeButton.current.querySelector("button").click(),
      AUTO_REVOKE_MS,
    );
    return () => clearTimeout(auto.current);
  }, []);

  const apps = [
    { name: "Rahul’s travel app" },
    { name: "Priya’s farming app" },
    { name: "Old test key", revoked },
  ];

  return (
    <div>
      <DotKeys playing={playing} revoked={revoked} />
      <ul className="landing-soft relative -mt-8.5 grid grid-cols-3 gap-2.5 min-[901px]:gap-4.5">
        {apps.map((app) => (
          <li
            key={app.name}
            style={{ animationPlayState: playing ? "running" : "paused" }}
            className="landing-sway relative origin-top pt-13 text-small min-[901px]:text-body"
          >
            <span
              aria-hidden="true"
              className="absolute top-0 left-1/2 h-18.5 border-l-[1.5px] border-text opacity-55"
            />
            <div
              className={cx(
                "light relative min-h-33 cut-corners px-2.5 pt-11 pb-4 leading-[1.35] transition-[background-color] duration-search [--cut:var(--cut-landing-tag)] min-[901px]:min-h-31 min-[901px]:px-4",
                app.revoked && "bg-accent",
              )}
            >
              <span
                aria-hidden="true"
                className="dark absolute top-3.75 left-1/2 size-3.5 -translate-x-1/2 rounded-full"
              />
              <span className="block font-medium">{app.name}</span>
              <span
                aria-live="polite"
                className={
                  app.revoked ? "font-medium text-on-accent" : "text-muted"
                }
              >
                {app.revoked ? "Blocked" : "Accepted"}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <div className="landing-soft mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <div ref={revokeButton}>
          <DemoButton
            busy={!revoked}
            onStart={stopAuto}
            onClick={() => setRevoked(!revoked)}
            className="w-53"
          >
            {revoked ? "Show it again" : "Revoke Old test key"}
          </DemoButton>
        </div>
        <button
          type="button"
          onClick={() => {
            stopAuto();
            setPlaying(!playing);
          }}
          className="min-h-11.5 px-2.5 text-body text-muted hover:text-text"
        >
          {playing ? "Pause" : "Play"}
        </button>
        <span className="ml-auto text-small text-muted">Sample data</span>
      </div>
    </div>
  );
}
