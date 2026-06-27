"use client";

import * as React from "react";
import { useDemo } from "./demo-store";

const MINUTES = { "1 min": 1, "5 min": 5, "15 min": 15, Never: 0 } as const;

/** Locks the app after the auto-lock period with no pointer or keyboard activity. */
export function useIdleLock() {
  const autoLock = useDemo((s) => s.prefs.autoLock);
  const locked = useDemo((s) => s.session.locked);

  React.useEffect(() => {
    const mins = MINUTES[autoLock];
    if (!mins || locked) return;
    let timer = window.setTimeout(lock, mins * 60_000);
    function lock() {
      useDemo.getState().lock();
    }
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(lock, mins * 60_000);
    };
    const events = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [autoLock, locked]);
}
