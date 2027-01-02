import { Button } from "../../components/ui/Button.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";

// For an account without keys. onCreate: opens the form of CreateKey.
export function NoKeys({ onCreate }) {
  return (
    <EmptyState
      title="No keys yet"
      text="Make one key for each app that uses your API."
      action={
        <Button variant="accent" onClick={onCreate}>
          Create your first key
        </Button>
      }
      picture={<EmptyRail />}
    />
  );
}

// A rail with three cords and the outline of a tag.
function EmptyRail() {
  return (
    <div
      aria-hidden="true"
      className="relative h-60 border-t-4 border-text min-[861px]:h-67.5"
    >
      {["left-[16%]", "left-1/2", "left-[84%]"].map((place) => (
        <span
          key={place}
          className={`absolute top-0 h-16 w-[1.5px] -translate-x-1/2 bg-text opacity-55 ${place}`}
        />
      ))}
      <svg
        viewBox="0 0 220 190"
        className="absolute top-16 left-1/2 w-55 -translate-x-1/2 fill-none stroke-input stroke-[1.5] [stroke-dasharray:7_7]"
      >
        <path d="M26 1h168l25 25v163H1V26z" />
        <circle cx="110" cy="26" r="7" />
      </svg>
    </div>
  );
}
