import { useState } from "react";
import { Button } from "../../components/ui/Button.jsx";
import { cx } from "../../lib/cx.js";
import { formatDayUtc } from "../../lib/dates.js";
import { chartSizes, hasDayName } from "./usageChart.js";

const number = (value) => value.toLocaleString("en");
// "1.5K", so it fits next to the chart
const shortNumber = (value) =>
  value.toLocaleString("en", { notation: "compact" });

const BAR_WIDTH = {
  7: "min(38px, 58%)",
  14: "min(28px, 58%)",
  30: "min(16px, 64%)",
};

// The bar of a day, in the shape of the key tags.
const CUT =
  "[clip-path:polygon(0_0,60%_0,100%_min(40%,9px),100%_100%,0_100%)]";

// While loading, all days look the same.
const RESTING = { up: 90, down: 10 };

/*
  Accepted and blocked requests of each day, as a chart or as a table.
  byDay:   from UsageDto, or stand-ins while it loads
  loading: show resting bars instead of numbers
*/
export function DailyChart({ byDay, loading, now }) {
  const [asTable, setAsTable] = useState(false);
  const days = byDay.map((day, index) => ({
    ...day,
    name: formatDayUtc(new Date(day.date), now),
    isToday: index === byDay.length - 1,
  }));

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <h2 id="daily">Requests per day</h2>
        <div className="ml-auto flex gap-5">
          <Legend className="bg-text">Accepted</Legend>
          <Legend className="bg-accent">Blocked</Legend>
        </div>
        <Button
          variant="outline"
          disabled={loading}
          onClick={() => setAsTable(!asTable)}
        >
          {asTable ? "Show chart" : "Show table"}
        </Button>
      </div>
      {asTable && !loading ? (
        <DayTable days={days} />
      ) : (
        <Columns days={days} loading={loading} />
      )}
    </div>
  );
}

function Legend({ className, children }) {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className={`size-3 rounded-full ${className}`}
      />
      {children}
    </span>
  );
}

function Columns({ days, loading }) {
  const { lines, columns } = chartSizes(days);

  return (
    <div aria-hidden={loading || undefined} className="flex gap-3.5">
      <div
        aria-hidden="true"
        className="relative h-60 w-7 text-caption text-muted"
      >
        {!loading &&
          lines.map(({ value, y }) => (
            <span
              key={value}
              className="absolute right-0 -translate-y-1/2"
              style={{ top: y }}
            >
              {shortNumber(value)}
            </span>
          ))}
      </div>
      <div className="relative min-w-0 flex-1">
        {lines.map(({ value, y }) => (
          <div
            key={value}
            aria-hidden="true"
            className="absolute inset-x-0 h-px bg-line"
            style={{ top: y }}
          />
        ))}
        <div className="relative flex">
          {days.map((day, index) => (
            <Column
              key={index}
              day={day}
              size={loading ? RESTING : columns[index]}
              index={index}
              count={days.length}
              loading={loading}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// A button, so the keyboard reaches the numbers of a day too.
function Column({ day, size, index, count, loading }) {
  const [open, setOpen] = useState(false);
  const { name, isToday, accepted, blocked } = day;
  const bar = cx(
    "absolute left-1/2 -translate-x-1/2 transition-[height,background-color] duration-chart ease-glide",
  );
  const width = BAR_WIDTH[count];
  const [dayOfMonth, ...month] = name.split(" ");

  return (
    <button
      type="button"
      disabled={loading}
      aria-label={`${name}: ${number(accepted)} accepted, ${number(blocked)} blocked`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      className="relative h-68 min-w-0 flex-1 cursor-default rounded-column transition-[background-color] duration-hover enabled:hover:bg-raised focus-visible:bg-raised"
    >
      <span
        className={cx(
          bar,
          CUT,
          "bottom-18.25",
          loading ? "bg-skeleton-shine" : "bg-text",
        )}
        style={{ width, height: size.up }}
      />
      <span
        className={cx(
          bar,
          "top-50.5",
          loading ? "bg-skeleton-shine" : "bg-accent",
        )}
        style={{ width, height: size.down }}
      />
      {hasDayName(index, count) && !loading && (
        <span className="absolute bottom-0 left-1/2 -translate-x-1/2 text-caption whitespace-nowrap text-muted">
          {dayOfMonth}
          <span className="max-[860px]:hidden"> {month[0]}</span>
        </span>
      )}
      {open && !loading && (
        <span
          className={cx(
            "pointer-events-none absolute z-2 flex animate-fade-in flex-col rounded-sm bg-text px-4 py-3 text-left text-caption whitespace-nowrap text-bg",
            // At the edges it must not leave the page.
            index < 2
              ? "left-0"
              : index > count - 3
                ? "right-0"
                : "left-1/2 -translate-x-1/2",
          )}
          style={{ bottom: Math.min(190, size.up + 82) }}
        >
          <strong className="font-semibold">
            {name}
            {isToday && " (so far)"}
          </strong>
          <span>{number(accepted)} accepted</span>
          <span>{number(blocked)} blocked</span>
        </span>
      )}
    </button>
  );
}

// The same numbers for screen readers and for exact values.
function DayTable({ days }) {
  const head =
    "h-10 border-b border-line pr-5 text-small font-normal text-muted last:pr-0";
  const cell =
    "h-14.5 border-b border-line pr-5 font-normal whitespace-nowrap last:pr-0";

  return (
    // It scrolls, so the keyboard must be able to reach it.
    <div
      tabIndex={0}
      role="region"
      aria-label="Requests per day table"
      className="h-68 overflow-auto"
    >
      <table className="w-full border-separate border-spacing-0">
        <thead>
          <tr>
            <th scope="col" className={`w-2/5 text-left ${head}`}>
              Day (UTC)
            </th>
            {["Accepted", "Blocked", "Total"].map((name) => (
              <th key={name} scope="col" className={`w-1/5 text-right ${head}`}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map(({ date, name, isToday, accepted, blocked }) => (
            <tr key={date}>
              <th scope="row" className={`text-left ${cell}`}>
                {name}
                {isToday && " (so far)"}
              </th>
              {[accepted, blocked, accepted + blocked].map((count, index) => (
                <td key={index} className={`text-right ${cell}`}>
                  {number(count)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
