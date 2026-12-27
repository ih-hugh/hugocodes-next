"use client";

import { useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { studioUrl } from "@/lib/studio";

const reel = `${studioUrl}/games/studio-reel`;

export function StudioReel() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <>
      <a
        href={`${reel}.mp4`}
        className="reel-trigger"
        aria-haspopup="dialog"
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || !dialog.current) return;
          event.preventDefault();
          setFailed(false);
          setOpen(true);
          dialog.current.showModal();
        }}
      >
        <span className="play-reel">
          <svg width="17" height="18" viewBox="0 0 17 18" fill="currentColor" aria-hidden="true">
            <path d="M3 2.5Q3 .8 4.5 1.65l11 6.5q1.4.85 0 1.7l-11 6.5Q3 17.2 3 15.5Z" />
          </svg>
        </span>
        <span>Studio reel</span>
        <span className="font-mono text-xs text-white/75">0:30</span>
      </a>
      <dialog
        ref={dialog}
        aria-labelledby="reel-heading"
        className="studio-player"
        onClose={() => setOpen(false)}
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
        {open && (failed ? (
          <p role="alert" className="p-6">
            The video couldn’t load.{" "}
            <a href={studioUrl} className="underline">Watch it on BytFrontier</a>
          </p>
        ) : (
          <video
            className="block aspect-video w-full bg-black"
            aria-label="Highlights from four BytFrontier games"
            autoPlay
            controls
            playsInline
            crossOrigin="anonymous"
            onError={(event) => {
              // React also forwards errors from sources skipped by their media query.
              if (event.target === event.currentTarget) setFailed(true);
            }}
          >
            <source src={`${reel}-mobile.mp4`} media="(max-width: 700px)" type="video/mp4" />
            <source src={`${reel}.mp4`} type="video/mp4" onError={() => setFailed(true)} />
            <track kind="captions" srcLang="en" label="English" src={`${reel}.vtt`} />
          </video>
        ))}
      </dialog>
    </>
  );
}
