import { Button } from "../../components/ui/Button.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";

// For an account whose keys were not used yet.
export function NoRequests() {
  return (
    <EmptyState
      title="No requests yet"
      text="They show up here as soon as an app uses its key."
      action={
        <Button variant="accent" to="/playground">
          Send a test request
        </Button>
      }
      picture={<FadingRows />}
    />
  );
}

// Four rows of a table that fade out. The middle bars have their own widths.
const ROWS = [
  ["w-[34%]", "opacity-100"],
  ["w-[26%]", "opacity-70"],
  ["w-[38%]", "opacity-45"],
  ["w-[30%]", "opacity-[.22]"],
];

function FadingRows() {
  return (
    <div aria-hidden="true">
      {ROWS.map(([width, opacity]) => (
        <div
          key={width}
          className={`flex h-12.75 items-center justify-between border-b border-line *:h-3 *:bg-line ${opacity}`}
        >
          <span className="w-[18%]" />
          <span className={width} />
          <span className="w-[14%]" />
        </div>
      ))}
    </div>
  );
}
