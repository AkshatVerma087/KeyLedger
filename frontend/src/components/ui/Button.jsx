import { Link } from "react-router";
import { cx } from "../../lib/cx.js";

const BASE =
  "inline-flex items-center justify-center gap-2.5 whitespace-nowrap select-none";

const VARIANTS = {
  primary: "rounded-full bg-text font-semibold text-bg active:scale-[.97]",
  accent:
    "rounded-full bg-accent font-semibold text-on-accent active:scale-[.97]",
  outline: "rounded-full border border-input hover:bg-raised",
  danger: "rounded-full border border-accent hover:bg-raised",
  // Pressing it turns the icon, not the button.
  icon: "size-12 shrink-0 rounded-full bg-raised *:transition-transform *:duration-enter *:ease-glide active:*:-rotate-40",
  link: "min-h-11 underline decoration-1 underline-offset-5 hover:decoration-2",
};

const DISABLED = {
  primary: "rounded-full bg-raised font-semibold text-muted",
  accent: "rounded-full bg-raised font-semibold text-muted",
  outline: "rounded-full border border-input opacity-45",
  danger: "rounded-full border border-accent opacity-45",
  icon: "size-12 shrink-0 rounded-full bg-raised opacity-45",
  link: "min-h-11 underline decoration-1 underline-offset-5 opacity-45",
};

const SIZES = {
  sm: "min-h-11 px-4 text-small",
  md: "min-h-12 px-5.5 text-body",
  lg: "min-h-14 px-7 text-button",
};

const DEFAULT_SIZE = {
  primary: "md",
  accent: "lg",
  outline: "sm",
  danger: "sm",
};

/*
  variant: primary, accent, outline, danger, icon or link
  size:    sm (44px), md (48px) or lg (56px); not for icon and link
  to:      makes it a link to another page
  label:   what an icon button does, for screen readers

  A disabled button stays in the tab order, so keyboard users do not lose
  their place when, for example, "Next" switches off on the last page.
*/
export function Button({
  variant = "primary",
  size = DEFAULT_SIZE[variant],
  to,
  label,
  disabled = false,
  type = "button",
  onClick,
  className,
  children,
  ...rest
}) {
  const classes = cx(
    BASE,
    SIZES[size],
    disabled
      ? DISABLED[variant]
      : cx(
          VARIANTS[variant],
          "transition-[padding,scale,background-color] ease-glide",
          // A large button grows a little wider under the mouse.
          size === "lg" ? "duration-menu hover:px-8.5" : "duration-hover",
        ),
    className,
  );

  if (to && !disabled) {
    return (
      <Link
        to={to}
        aria-label={label}
        onClick={onClick}
        className={classes}
        {...rest}
      >
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      aria-label={label}
      aria-disabled={disabled || undefined}
      // preventDefault also stops a disabled submit button sending its form.
      onClick={disabled ? (event) => event.preventDefault() : onClick}
      className={classes}
      {...rest}
    >
      {children}
    </button>
  );
}
