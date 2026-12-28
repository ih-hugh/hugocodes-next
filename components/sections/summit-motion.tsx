"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useIntro } from "@/components/motion/intro-context";
import { animateLandscapes } from "@/lib/summit/landscape";

const reduced = "(prefers-reduced-motion: reduce), (prefers-reduced-data: reduce)";
type NetworkNavigator = Navigator & {
  connection?: EventTarget & { saveData?: boolean };
};

function connection() {
  return (navigator as NetworkNavigator).connection;
}

function subscribe(update: () => void) {
  const media = matchMedia(reduced);
  const network = connection();
  media.addEventListener("change", update);
  network?.addEventListener("change", update);
  return () => {
    media.removeEventListener("change", update);
    network?.removeEventListener("change", update);
  };
}

function motionAllowed() {
  return !matchMedia(reduced).matches && !connection()?.saveData;
}

export function SummitMotion() {
  const button = useRef<HTMLButtonElement>(null);
  const [paused, setPaused] = useState(false);
  const { introDone } = useIntro();
  const allowed = useSyncExternalStore(subscribe, motionAllowed, () => false);

  useEffect(() => {
    const banner = button.current?.closest<HTMLElement>(".summit");
    if (banner && introDone && allowed && !paused) return animateLandscapes(banner);
  }, [allowed, introDone, paused]);

  return (
    <button
      ref={button}
      type="button"
      className="summit-motion"
      disabled={!allowed || !introDone}
      aria-label={paused ? "Resume banner animation" : "Pause banner animation"}
      onClick={() => setPaused((value) => !value)}
    >
      <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        {paused ? <path d="M5 2 18 10 5 18Z" /> : <path d="M4 3h4v14H4zM12 3h4v14h-4z" />}
      </svg>
    </button>
  );
}
