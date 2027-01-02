// The sizes of the chart "Requests per day". Accepted requests go up from the
// zero line, blocked ones go down from it.

export const UP_PX = 200; // from the zero line to the top grid line
const DOWN_PX = 42; // the room below the zero line, above the day names
const LINES = 3; // grid lines above the zero line
const SMALLEST_PX = 2; // one request among thousands must still be seen

// The next round number, so the grid lines say 150, 300 and 450.
function roundStep(number) {
  if (number <= 1) return 1;
  const power = 10 ** Math.floor(Math.log10(number));
  return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
    .map((factor) => factor * power)
    .find((step) => step >= number && Number.isInteger(step));
}

/*
  byDay: from UsageDto. Gives:
  lines:   [{ value, y }], from the top to zero. y is in px from the top.
  columns: [{ up, down }], the heights in px, one for each day
*/
export function chartSizes(byDay) {
  const mostAccepted = Math.max(...byDay.map((day) => day.accepted));
  const mostBlocked = Math.max(...byDay.map((day) => day.blocked));

  // Both use the same scale, and the blocked ones have less room.
  const most = Math.max(mostAccepted, mostBlocked * (UP_PX / DOWN_PX));
  const step = roundStep(most / LINES);
  const scale = UP_PX / (step * LINES);
  const height = (count) =>
    count === 0 ? 0 : Math.max(SMALLEST_PX, Math.round(count * scale));

  return {
    lines: Array.from({ length: LINES + 1 }, (_, index) => {
      const value = step * (LINES - index);
      return { value, y: UP_PX - value * scale };
    }),
    columns: byDay.map(({ accepted, blocked }) => ({
      up: height(accepted),
      down: height(blocked),
    })),
  };
}

// With many days there is no room for every name. The last day always has one.
export function hasDayName(index, count) {
  const every = count <= 7 ? 1 : count <= 14 ? 2 : 5;
  return (count - 1 - index) % every === 0;
}
