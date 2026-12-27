"use client";

import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { openFilm, type FilmSession, type FilmPrompt } from "@/lib/studio-video";

export function StudioReel() {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const session = useRef<FilmSession | null>(null);
  const [prompt, setPrompt] = useState<FilmPrompt>(null);
  useEffect(() => () => session.current?.destroy(), []);

  function watch() {
    if (!dialog.current || dialog.current.open) return;
    setPrompt(null);
    dialog.current.showModal();
    session.current = openFilm({
      src: "/media/studio-reel.mp4",
      mount(video) {
        video.className = "block aspect-video w-full bg-black";
        video.setAttribute("aria-label", "Highlights from four BytFrontier games");
        stage.current!.prepend(video);
      },
      prompt: setPrompt,
    });
  }

  return (
    <>
      <button type="button" className="reel-trigger cursor-pointer" aria-haspopup="dialog" onClick={watch}>
        <span className="play-reel">
          <svg width="17" height="18" viewBox="0 0 17 18" fill="currentColor" aria-hidden="true">
            <path d="M3 2.5Q3 .8 4.5 1.65l11 6.5q1.4.85 0 1.7l-11 6.5Q3 17.2 3 15.5Z" />
          </svg>
        </span>
        <span>Studio reel</span>
        <span className="font-mono text-xs text-white/75">0:30</span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="reel-heading"
        className="studio-player"
        onClose={(event) => {
          if (!event.currentTarget.open) session.current?.destroy();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-2">
          <h2 id="reel-heading" className="font-medium">BytFrontier studio reel</h2>
          <form method="dialog">
            <button aria-label="Close reel" className="grid size-11 cursor-pointer place-items-center rounded-full hover:bg-white/10">
              <HugeiconsIcon icon={Cancel01Icon} size={22} aria-hidden />
            </button>
          </form>
        </div>
        <div ref={stage} className="relative aspect-video bg-black">
          {prompt && (
            <button type="button" className="absolute inset-0 m-auto h-fit w-fit cursor-pointer rounded-full bg-white px-5 py-3 text-black"
              onClick={() => session.current?.retry()}>
              {prompt === "play" ? "Play reel" : "Try again"}
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
