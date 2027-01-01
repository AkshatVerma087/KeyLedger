import { useEffect, useState } from "react";

/*
  Counts down in whole seconds.
  secondsLeft: 0 when it is not running
  start(seconds), stop()

  It looks at the clock instead of counting ticks, because the browser slows
  timers down in a tab that is not open.
*/
export function useCountdown() {
  const [endsAt, setEndsAt] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (endsAt === null) return;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) setEndsAt(null);
    }, 250);
    return () => clearInterval(timer);
  }, [endsAt]);

  function start(seconds) {
    setSecondsLeft(seconds);
    setEndsAt(Date.now() + seconds * 1000);
  }

  function stop() {
    setSecondsLeft(0);
    setEndsAt(null);
  }

  return { secondsLeft, start, stop };
}

// 65 gives "1:05"
export const formatCountdown = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
