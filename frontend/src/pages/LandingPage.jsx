import {
  BIG_HEADING,
  ChartExample,
  CodeExample,
  LeakExample,
  RotateExample,
} from "../features/landing/Examples.jsx";
import { Hero } from "../features/landing/Hero.jsx";
import { CreateFirstKey } from "../features/landing/LandingLinks.jsx";
import { LANDING_MOTION } from "../features/landing/landingMotion.js";
import { LimitDemo } from "../features/landing/LimitDemo.jsx";
import { Steps } from "../features/landing/Steps.jsx";
import { cx } from "../lib/cx.js";
import { useTabTitle } from "../lib/useTabTitle.js";

// Everything here is sample data, and the page sends nothing.
export default function LandingPage() {
  useTabTitle("APILedger: a key for every app that uses your API");

  return (
    <>
      <style>{LANDING_MOTION}</style>
      <Hero />
      <Steps />
      <LeakExample />
      <LimitDemo />
      <RotateExample />
      <ChartExample />
      <CodeExample />
      <section
        aria-labelledby="end"
        className="pt-[clamp(40px,5vw,72px)] pb-[clamp(64px,8vw,120px)]"
      >
        <h2 id="end" className={cx(BIG_HEADING, "landing-in")}>
          Know which app is calling your API
        </h2>
        <CreateFirstKey className="landing-in mt-[clamp(28px,4vw,56px)]" />
      </section>
    </>
  );
}
