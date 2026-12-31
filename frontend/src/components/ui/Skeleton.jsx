import { cx } from "../../lib/cx.js";

/*
  Covers text while it loads, then fades away:

    <Skeleton loading={isPending}>{data?.total ?? "1,234"}</Skeleton>

  While loading, give it a stand-in of about the right length. The stand-in is
  the real element, only hidden, so the height is already right and nothing
  jumps when the data arrives. Screen readers skip it; set aria-busy on the
  area that loads.
*/
export function Skeleton({ loading, className, children }) {
  return (
    <span className={cx("relative inline-block", className)}>
      <span className={loading ? "invisible" : undefined}>{children}</span>
      <span
        aria-hidden="true"
        className={cx(
          "pointer-events-none absolute inset-x-0 inset-y-[.08em] rounded-skeleton",
          "bg-[linear-gradient(100deg,var(--skeleton)_35%,var(--skeleton-shine)_50%,var(--skeleton)_65%)] bg-size-[300%_100%]",
          "transition-opacity duration-skeleton",
          loading ? "animate-sheen" : "opacity-0",
        )}
      />
    </span>
  );
}
