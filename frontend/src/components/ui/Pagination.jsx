import { Button } from "./Button.jsx";

// Previous, "Page 1 of 537", Next. Pages start at 1.
export function Pagination({ page, pages, onChange, label = "Pages" }) {
  return (
    <nav
      aria-label={label}
      className="flex w-full items-center justify-between gap-3"
    >
      <Button
        variant="outline"
        size="md"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </Button>
      <p role="status" className="text-center">
        Page {page.toLocaleString("en")} of {pages.toLocaleString("en")}
      </p>
      <Button
        variant="outline"
        size="md"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </Button>
    </nav>
  );
}
