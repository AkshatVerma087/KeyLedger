// Joins class names and skips the empty ones: cx("a", isOpen && "b")
export const cx = (...names) => names.filter(Boolean).join(" ");
