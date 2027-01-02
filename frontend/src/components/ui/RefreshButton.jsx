import { Button } from "./Button.jsx";
import { RefreshIcon } from "./icons.jsx";

// Loads the data of a page again. The icon turns while it loads, but not with
// reduced motion, so say "Loading" in words on the page too.
export function RefreshButton({ loading, onClick }) {
  return (
    <Button
      variant="icon"
      label="Refresh"
      onClick={() => {
        if (!loading) onClick();
      }}
    >
      <RefreshIcon className={loading ? "animate-spin" : undefined} />
    </Button>
  );
}
