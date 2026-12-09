"use client";
import { useCallback, useLayoutEffect, useState } from "react";
import { CalendarIntro } from "./CalendarIntro";

const SEEN_KEY = "occasio-intro-seen";
const HOLD_CLASS = "splash-hold";

/** True the first time the landing page opens in this browser session (or when ?intro is set). */
function shouldPlay(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const forced = new URLSearchParams(window.location.search).has("intro");
  try {
    const seen = sessionStorage.getItem(SEEN_KEY) === "1";
    sessionStorage.setItem(SEEN_KEY, "1");
    return forced || !seen;
  } catch {
    return true;
  }
}

/**
 * Plays the calendar intro once per session. The page is hidden (HOLD_CLASS) while
 * the intro runs; reduced-motion users and repeat visits see the page immediately.
 */
export function Intro() {
  const [playing, setPlaying] = useState(false);

  useLayoutEffect(() => {
    if (!shouldPlay()) return;
    document.documentElement.classList.add(HOLD_CLASS);
    const start = setTimeout(() => setPlaying(true), 0);
    return () => clearTimeout(start);
  }, []);

  const finish = useCallback(() => {
    document.documentElement.classList.remove(HOLD_CLASS);
    setPlaying(false);
  }, []);

  return playing ? <CalendarIntro onDone={finish} /> : null;
}
