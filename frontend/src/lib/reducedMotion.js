// True when the device asks for less motion. CSS animations are already off
// then (motion.css); this is for motion made with JavaScript.
export const wantsLessMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
