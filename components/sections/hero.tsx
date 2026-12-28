import Image from "next/image";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown02Icon,
  ArrowUpRight01Icon,
  Location01Icon,
} from "@hugeicons/core-free-icons";
import { personalInfo, resumeUrls } from "@/lib/resume-data";
import { StudioReel } from "./studio-reel";
import { SummitMotion } from "./summit-motion";

function SiteHeader() {
  return (
    <header className="site-width flex items-center justify-between gap-3 py-5 sm:py-7">
      <a href="#hero" aria-label="HugoCodes home" className="wordmark">
        <svg viewBox="0 0 32 24" fill="currentColor" width="31" height="24" aria-hidden="true">
          <path d="M1 2h5v4h5v4h5v5h-5v4H6v4H1v-5h5v-4h4v-3H6V7H1zM17 18h14v5H17z" />
        </svg>
        <span>hugo<span className="text-[var(--mint)]">codes</span></span>
      </a>
      <nav aria-label="Main" className="flex items-center gap-4 text-sm font-medium sm:gap-7 md:gap-9">
        <a className="hidden sm:inline-flex" href="#projects">BytFrontier</a>
        <a className="hidden md:inline-flex" href="#about">About</a>
        <a className="hidden md:inline-flex" href="#experience">Experience</a>
        <a className="inline-flex" href="#contact">Contact</a>
        <a className="resume-link" href={resumeUrls.pdf} target="_blank" rel="noopener">
          Résumé <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} aria-hidden />
        </a>
      </nav>
    </header>
  );
}

export function Hero() {
  return (
    <div className="summit">
      <Image
        src="/studio/summit.webp"
        alt=""
        fill
        unoptimized
        preload
        className="summit-art"
      />
      <canvas
        data-summit
        aria-hidden="true"
        className="summit-art"
        width={1942}
        height={809}
      />
      <div className="relative">
        <SiteHeader />
        <div className="site-width summit-body">
          <div className="summit-copy" id="profile">
            <p className="eyebrow flex items-center gap-2">
              <HugeiconsIcon icon={Location01Icon} size={16} aria-hidden />
              {personalInfo.location}
            </p>
            <h1 className="mt-5">
              {personalInfo.name}<span className="pixel-dot" aria-hidden="true" />
            </h1>
            <p className="summit-role">{personalInfo.title}</p>
            <p className="summit-intro">
              I build cryptographic software at <strong>{personalInfo.employer}</strong> and help our
              Security Engineering team use coding agents like Devin. I also run{" "}
              <strong>BytFrontier</strong>, an independent game studio and publisher.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-2">
              <a href="#projects" className="action">
                Explore BytFrontier <HugeiconsIcon icon={ArrowDown02Icon} size={18} aria-hidden />
              </a>
              <a href="#experience" className="text-link">
                Experience <HugeiconsIcon icon={ArrowDown02Icon} size={17} aria-hidden />
              </a>
            </div>
          </div>
          <div className="summit-controls">
            <StudioReel />
            <SummitMotion />
          </div>
        </div>
      </div>
    </div>
  );
}
