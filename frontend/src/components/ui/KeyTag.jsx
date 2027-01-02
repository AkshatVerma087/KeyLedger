import { cx } from "../../lib/cx.js";
import { TONES } from "./Card.jsx";

const SIZES = {
  sm: {
    paper: "px-5.5 pt-12.5 pb-5.5 [--cut:var(--cut-tag)]",
    hole: "top-4.5 size-3.5",
  },
  md: {
    paper: "px-6 pt-14.5 pb-5.5 [--cut:var(--cut-tag)]",
    hole: "top-5 size-3.5",
  },
  lg: {
    paper:
      "px-5 pt-19 pb-9 [--cut:44px] min-[861px]:px-[clamp(22px,3vw,40px)]",
    hole: "top-6 size-5.5",
  },
};

/*
  A paper tag with a hole and two cut corners.
  size: md, sm for a short message, or lg for a tag with a form on it
  cord: length of the cord it hangs from, in px or as a CSS length. Leave it
        out for no cord.
*/
export function Tag({
  tone = "light",
  size = "md",
  cord = 0,
  className,
  children,
}) {
  const sizes = SIZES[size];
  return (
    // The hole shows the colour behind the tag, so it is read out here.
    <div className="relative [--hole:var(--bg)]" style={{ paddingTop: cord }}>
      {cord !== 0 && (
        <span
          aria-hidden="true"
          className="absolute top-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-current opacity-55"
          style={{ height: cord }}
        />
      )}
      <div
        className={cx(
          TONES[tone],
          "relative cut-corners",
          sizes.paper,
          className,
        )}
      >
        <span
          aria-hidden="true"
          className={cx(
            "absolute left-1/2 -translate-x-1/2 rounded-full bg-(--hole)",
            sizes.hole,
          )}
        />
        {children}
      </div>
    </div>
  );
}

// Lines with a label on the left and its value on the right.
// facts: [{ label, value }]
export function Facts({ facts }) {
  return (
    <dl>
      {facts.map(({ label, value }) => (
        <div
          key={label}
          className="flex justify-between gap-4 border-t border-line py-3"
        >
          <dt className="text-muted">{label}</dt>
          <dd className="text-right">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/*
  The look of an API key: a name, the start of the key and a few facts.
  tone:     dark for a revoked key
  facts:    [{ label, value }]
  children: what goes below the facts, such as buttons
*/
export function KeyTag({
  name,
  prefix,
  facts,
  tone,
  cord,
  heading: Heading = "h2",
  children,
}) {
  return (
    <article>
      <Tag tone={tone} cord={cord}>
        <Heading className="text-heading wrap-anywhere">{name}</Heading>
        <p className="mt-1.5 mb-4 font-mono text-caption text-muted">
          {prefix}
        </p>
        <Facts facts={facts} />
        {children && (
          <div className="mt-4 flex flex-wrap gap-2">{children}</div>
        )}
      </Tag>
    </article>
  );
}
