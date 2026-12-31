import { cx } from "../../lib/cx.js";
import { TONES } from "./Card.jsx";

/*
  A paper tag with a hole and two cut corners.
  cord: length in px of the cord it hangs from. Leave it out for no cord.
*/
export function Tag({ tone = "light", cord = 0, className, children }) {
  return (
    // The hole shows the colour behind the tag, so it is read out here.
    <div className="relative [--hole:var(--bg)]" style={{ paddingTop: cord }}>
      {cord > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-current opacity-55"
          style={{ height: cord }}
        />
      )}
      <div
        className={cx(
          TONES[tone],
          "relative cut-corners px-6 pt-14.5 pb-5.5 [--cut:var(--cut-tag)]",
          className,
        )}
      >
        <span
          aria-hidden="true"
          className="absolute top-5 left-1/2 size-3.5 -translate-x-1/2 rounded-full bg-(--hole)"
        />
        {children}
      </div>
    </div>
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
        {children && (
          <div className="mt-4 flex flex-wrap gap-2">{children}</div>
        )}
      </Tag>
    </article>
  );
}
