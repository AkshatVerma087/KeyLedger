import { cx } from "../../lib/cx.js";

/*
  The paper colours for Card and Tag. A light card cannot be seen on a light
  area: use dark there.
*/
export const TONES = {
  light: "light",
  dark: "dark bg-raised [--line:var(--raised-line)]",
  // Everything on orange is dark: the muted text would be too hard to read.
  accent:
    "light bg-accent text-on-accent [--input:var(--on-accent)] [--line:var(--on-accent)] [--muted:var(--on-accent)]",
};

// A sheet of paper with the top right corner cut off.
export function Card({
  as: Element = "section",
  tone = "light",
  className,
  children,
  ...rest
}) {
  return (
    <Element
      className={cx(
        TONES[tone],
        "cut-corner p-[clamp(20px,2.4vw,34px)]",
        className,
      )}
      {...rest}
    >
      {children}
    </Element>
  );
}
