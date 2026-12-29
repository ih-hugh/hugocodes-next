"use client";

import { useSyncExternalStore, type Ref } from "react";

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

export function useMotionAllowed() {
  return useSyncExternalStore(subscribe, motionAllowed, () => false);
}

type MotionButtonProps = {
  ref?: Ref<HTMLButtonElement>;
  scene: "banner" | "climb";
  disabled: boolean;
  paused: boolean;
  onClick: () => void;
};

export function MotionButton({ ref, scene, disabled, paused, onClick }: MotionButtonProps) {
  return (
    <button
      ref={ref}
      type="button"
      className="summit-motion"
      disabled={disabled}
      aria-label={`${paused ? "Resume" : "Pause"} ${scene} animation`}
      onClick={onClick}
    >
      <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        {paused ? <path d="M5 2 18 10 5 18Z" /> : <path d="M4 3h4v14H4zM12 3h4v14h-4z" />}
      </svg>
    </button>
  );
}
