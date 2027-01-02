"use client";

import { useEffect, useRef } from "react";

/** Runs `fn` now and then every `ms` after it settles, while `on`. Pauses while the tab is hidden, unless `always`. */
export function useEvery(fn: () => Promise<unknown>, ms: number, on = true, always = false) {
  const latest = useRef(fn);
  latest.current = fn;
  useEffect(() => {
    if (!on) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (always || document.visibilityState === "visible") await latest.current().catch(() => {});
      if (!stopped) timer = setTimeout(tick, ms);
    };
    void tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [ms, on, always]);
}
