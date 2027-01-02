/*
  The motion of the landing page, used by its sections as plain classes.

  At the start: landing-line and landing-soft.
  While scrolling: landing-in, landing-word, landing-slide, landing-wipe and
  landing-grow. Browsers without scroll timelines show the finished page, and
  so does a device that asks for less motion.
*/
export const LANDING_MOTION = `
  .landing-line > span { animation: landing-line 1.1s .1s var(--ease-landing) backwards; }
  .landing-line:nth-child(2) > span { animation-delay: .2s; }
  .landing-line:nth-child(3) > span { animation-delay: .3s; }
  .landing-soft { animation: landing-soft .9s .55s var(--ease-landing) backwards; }
  .landing-swap { animation: landing-soft .5s var(--ease-landing); }
  .landing-sway { animation: landing-sway 5s ease-in-out infinite alternate; }
  .landing-sway:nth-child(2) { animation-delay: -2s; animation-duration: 6s; }
  .landing-sway:nth-child(3) { animation-delay: -3.5s; }

  @keyframes landing-line { from { transform: translateY(112%); } }
  @keyframes landing-soft { from { opacity: 0; transform: translateY(18px); } }
  @keyframes landing-sway {
    from { transform: rotate(-1.3deg); }
    to { transform: rotate(1.3deg); }
  }

  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      .landing-in { animation: landing-in linear both; animation-timeline: view(); animation-range: entry 0% entry 110%; }
      .landing-word { animation: landing-word linear both; animation-timeline: view(); animation-range: entry 60% cover 42%; }
      .landing-word:nth-child(3n+2) { animation-range: entry 90% cover 46%; }
      .landing-word:nth-child(3n) { animation-range: entry 120% cover 50%; }
      .landing-slide { animation: landing-slide linear both; animation-timeline: view(); animation-range: entry 20% cover 46%; }
      .landing-wipe { animation: landing-wipe linear both; animation-timeline: view(); animation-range: entry 20% cover 40%; }
      .landing-grow i { transform-origin: bottom; animation: landing-grow linear both; animation-timeline: view(); animation-range: entry 0% cover 44%; }
    }
  }
  @keyframes landing-in { from { opacity: 0; transform: translateY(56px); } }
  @keyframes landing-word { from { color: var(--unlit); } }
  @keyframes landing-slide { from { transform: translateX(-50%); } }
  @keyframes landing-wipe {
    from { clip-path: inset(0 100% 0 0); }
    to { clip-path: inset(0); }
  }
  @keyframes landing-grow { from { transform: scaleY(.04); } }
`;
