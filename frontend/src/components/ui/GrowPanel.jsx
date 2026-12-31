import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cx } from "../../lib/cx.js";
import { focusQuietly, keepTabInside } from "../../lib/focus.js";
import { Button } from "./Button.jsx";
import { CloseIcon } from "./icons.jsx";

const CLOSED_HEIGHT = 48;

/*
  One box that grows from a button into a panel, for a menu or a short form.

  open, onOpenChange  the page decides if it is open
  title               shows a heading and a close button instead of the button.
                      Leave it out for a menu, where the button stays on top.
  width, openWidth    any CSS width
  align               "left" or "right": the side that stays still
  tone                "raised" or "accent", for the closed button
  locked              Escape and clicks outside no longer close it. Use it while
                      a request runs or a new API key is shown. The close button
                      always works.

  When it opens, focus goes to the element with data-autofocus, or else to the
  heading. When it closes, focus goes back to the button.
*/
export function GrowPanel({
  label,
  buttonLabel,
  icon,
  iconAfter,
  tone = "raised",
  open,
  onOpenChange,
  title,
  width,
  openWidth,
  align = "left",
  locked = false,
  popup = "dialog",
  onButtonKeyDown,
  className,
  children,
}) {
  const box = useRef(null);
  const content = useRef(null);
  const button = useRef(null);
  const heading = useRef(null);
  const wasOpen = useRef(false);
  const headingId = useId();
  const [height, setHeight] = useState(CLOSED_HEIGHT);

  const close = () => onOpenChange(false);
  const isForm = title !== undefined;

  // The box follows the height of its content, also when that changes.
  useLayoutEffect(() => {
    if (!open) return;
    const measure = () => setHeight(content.current.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content.current);
    return () => observer.disconnect();
  }, [open]);

  useEffect(() => {
    if (open) {
      const first = box.current.querySelector("[data-autofocus]");
      focusQuietly(first ?? heading.current);
    } else if (wasOpen.current) {
      focusQuietly(button.current);
    }
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open || locked) return;
    function onPointerDown(event) {
      if (!box.current.contains(event.target)) onOpenChange(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, locked, onOpenChange]);

  function onKeyDown(event) {
    if (!open) return;
    if (event.key === "Escape") {
      // Only this panel closes, not a dialog around it.
      event.preventDefault();
      event.stopPropagation();
      if (!locked) close();
    } else if (isForm) {
      keepTabInside(event, box.current);
    }
  }

  return (
    <div
      className={cx("relative h-12 max-w-full", className)}
      style={{ width }}
    >
      <div
        ref={box}
        role={open && isForm ? "dialog" : undefined}
        aria-labelledby={open && isForm ? headingId : undefined}
        // A click on plain text keeps focus here, so Escape still works.
        tabIndex={open ? -1 : undefined}
        onKeyDown={onKeyDown}
        className={cx(
          "absolute top-0 overflow-clip outline-none",
          "transition-[width,height,border-radius,background-color] duration-menu ease-glide",
          align === "right" ? "right-0" : "left-0",
          open
            ? "light z-20 rounded-menu shadow-menu"
            : cx(
                "z-10 rounded-button",
                tone === "accent" ? "bg-accent text-on-accent" : "bg-raised",
              ),
        )}
        style={{
          width: open ? openWidth : "100%",
          height: open ? height : CLOSED_HEIGHT,
        }}
      >
        <div ref={content}>
          <button
            ref={button}
            type="button"
            aria-label={buttonLabel}
            aria-haspopup={popup}
            aria-expanded={open}
            hidden={open && isForm}
            onClick={() => onOpenChange(!open)}
            onKeyDown={onButtonKeyDown}
            className={cx(
              "group h-12 w-full items-center justify-center gap-2 rounded-button px-3.5 font-semibold whitespace-nowrap focus-visible:-outline-offset-5 sm:px-5",
              open && isForm ? "hidden" : "flex",
            )}
          >
            {icon}
            <span className="truncate">{label}</span>
            {iconAfter}
          </button>

          {open && !isForm && <div className="animate-unfold">{children}</div>}

          {open && isForm && (
            <div className="animate-unfold px-6 pt-5 pb-6">
              <div className="mb-3 flex items-center justify-between gap-4">
                <h2 id={headingId} ref={heading} tabIndex={-1}>
                  {title}
                </h2>
                <Button
                  variant="icon"
                  label="Close"
                  onClick={close}
                  className="-mr-2"
                >
                  <CloseIcon />
                </Button>
              </div>
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
