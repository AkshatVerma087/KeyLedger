// Every icon is hidden from screen readers: the button around it has the label.
function Icon({ size, strokeWidth = 2, className, children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

export const PlusIcon = (props) => (
  <Icon size={14} {...props}>
    <path d="M7 2v10M2 7h10" />
  </Icon>
);

export const ChevronIcon = (props) => (
  <Icon size={14} {...props}>
    <path d="M3 5l4 4 4-4" />
  </Icon>
);

export const CloseIcon = (props) => (
  <Icon size={16} {...props}>
    <path d="M3 3l10 10M13 3L3 13" />
  </Icon>
);

export const SearchIcon = (props) => (
  <Icon size={20} {...props}>
    <circle cx="9" cy="9" r="5.5" />
    <path d="M13.2 13.2L17 17" />
  </Icon>
);

export const RefreshIcon = (props) => (
  <Icon size={20} strokeWidth={1.8} {...props}>
    <path d="M16.5 10a6.5 6.5 0 1 1-2-4.7M16.5 2.5v3.5H13" />
  </Icon>
);
