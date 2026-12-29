"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MotionButton, useMotionAllowed } from "@/components/motion/scene-motion";
import { animateAscent } from "@/lib/ascent/animate";

export function Ascent() {
  const stage = useRef<HTMLDivElement>(null);
  const animation = useRef<ReturnType<typeof animateAscent>>(null);
  const [paused, setPaused] = useState(false);
  const allowed = useMotionAllowed();

  useEffect(() => {
    if (!allowed || !stage.current) return;
    const scene = animateAscent(stage.current);
    animation.current = scene;
    return () => {
      scene?.destroy();
      animation.current = null;
    };
  }, [allowed]);

  useEffect(() => {
    animation.current?.setPaused(paused);
  }, [allowed, paused]);

  return (
    <div className="ascent" ref={stage} data-paused={paused || undefined}>
      <div className="ascent-scene" aria-hidden="true">
        <Image className="ascent-range" src="/studio/ascent/range.webp" alt=""
          width={1402} height={1122} unoptimized />
        <canvas className="ascent-range" width={1402} height={1122} />
        <div className="ascent-ridge">
          <Image src="/studio/ascent/ridge.webp" alt="" width={1024} height={1536} unoptimized />
          <Image className="ascent-traveler" src="/studio/ascent/trailhead.webp" alt=""
            width={256} height={384} unoptimized />
          <canvas className="ascent-traveler" width={256} height={384} />
        </div>
        <Image className="ascent-pines" src="/studio/ascent/pines.webp" alt=""
          width={384} height={576} unoptimized />
      </div>
      <MotionButton
        scene="climb"
        disabled={!allowed}
        paused={paused}
        onClick={() => setPaused((value) => !value)}
      />
    </div>
  );
}
