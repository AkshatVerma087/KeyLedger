import { useEffect, useRef } from "react";
import { wantsLessMotion } from "../../lib/reducedMotion.js";
import { ARRIVED, drawKeys, makeKeys } from "./drawKeys.js";

const FALL_SECONDS = 1.5;

/*
  Three keys made of dots, on a canvas. They turn slowly while playing. When
  revoked, the last one falls apart.

  It only draws while something moves and the keys are on the screen.
*/
export function DotKeys({ playing, revoked }) {
  const element = useRef(null);
  const wanted = useRef({ playing, revoked });
  const wake = useRef(null);

  useEffect(() => {
    const canvas = element.current;
    const context = canvas.getContext("2d");
    const style = getComputedStyle(canvas);
    const colours = {
      working: style.getPropertyValue("--text"),
      revoked: style.getPropertyValue("--accent"),
    };
    const keys = makeKeys();
    const lessMotion = wantsLessMotion();
    let time = lessMotion ? ARRIVED : 0;
    let fall = 0;
    let mouse = null;
    let isVisible = false;
    let frame = null;
    let last = 0;

    function draw() {
      const { clientWidth: width, clientHeight: height } = canvas;
      drawKeys(context, keys, { width, height, time, fall, mouse, colours });
    }

    function step(now) {
      // After a pause or in a slow browser, go on from the same place.
      const passed = Math.min((now - last) / 1000, 0.05);
      last = now;
      const { playing, revoked } = wanted.current;
      if (playing) time += passed;

      const target = revoked ? 1 : 0;
      const most = lessMotion && !playing ? 1 : passed / FALL_SECONDS;
      fall += Math.sign(target - fall) * Math.min(Math.abs(target - fall), most);

      draw();
      const isMoving = playing || fall !== target;
      frame = isVisible && isMoving ? requestAnimationFrame(step) : null;
    }

    function start() {
      if (frame !== null || !isVisible) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
    wake.current = start;

    function onPointerMove(event) {
      const box = canvas.getBoundingClientRect();
      mouse = { x: event.clientX - box.left, y: event.clientY - box.top };
    }
    if (!lessMotion) window.addEventListener("pointermove", onPointerMove);

    const sizes = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    });
    sizes.observe(canvas);

    const view = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      start();
    });
    view.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
      sizes.disconnect();
      view.disconnect();
    };
  }, []);

  useEffect(() => {
    wanted.current = { playing, revoked };
    wake.current();
  }, [playing, revoked]);

  return (
    <div
      role="img"
      aria-label="Three keys drawn in dots, one for each app. When Old test key is revoked, its key falls apart and the other two stay whole."
      className="relative h-[clamp(330px,34vw,500px)]"
    >
      <canvas
        ref={element}
        className="pointer-events-none absolute -top-15 -left-15 h-[calc(100%+120px)] w-[calc(100%+120px)] max-w-none"
      />
    </div>
  );
}
