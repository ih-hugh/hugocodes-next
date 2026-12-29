"use client";

import { useEffect, useRef, useState } from "react";
import { MotionButton, useMotionAllowed } from "@/components/motion/scene-motion";
import { animateLandscapes } from "@/lib/summit/landscape";

export function SummitMotion() {
  const button = useRef<HTMLButtonElement>(null);
  const [paused, setPaused] = useState(false);
  const allowed = useMotionAllowed();

  useEffect(() => {
    const banner = button.current?.closest<HTMLElement>(".summit");
    if (banner && allowed && !paused) return animateLandscapes(banner);
  }, [allowed, paused]);

  return (
    <MotionButton
      ref={button}
      scene="banner"
      disabled={!allowed}
      paused={paused}
      onClick={() => setPaused((value) => !value)}
    />
  );
}
