import { HugeiconsIcon } from "@hugeicons/react";
import { FileDownloadIcon } from "@hugeicons/core-free-icons";
import { resumeUrls } from "@/lib/resume-data";

export function About() {
  return (
    <div className="site-width section-layout">
      <h2 className="section-title">About me</h2>
      <div className="space-y-5">
        <p className="lead-copy">
          I’m a software engineer and game developer based in Hollywood, Florida.
          I’ve been building software since 2014.
        </p>
        <p className="section-copy">
          The first time I worked at Truist, I built tools that let other engineers
          use cryptographic services from a browser or a command line. I came back in
          late October 2026 to work on the software and architecture behind secure systems.
        </p>
        <p className="section-copy">
          At BytFrontier, I use coding agents to prototype game mechanics and
          write tests. In Ballout Pixel HD, a test can tell me if a pass reached
          the right player. To know if the timing feels right, I have to pick up
          the controls.
        </p>
        <p className="section-copy">
          Outside the studio, I’m also working on <strong>TheWay</strong>, a personal
          project for daily Orthodox Christian prayer, Scripture reading and reflection.
        </p>
        <div className="flex flex-wrap gap-x-7 gap-y-1 pt-2">
          {Object.entries(resumeUrls).map(([format, url]) => (
            <a className="text-link" key={format} download href={url}>
              <HugeiconsIcon icon={FileDownloadIcon} aria-hidden size={18} />
              Résumé ({format.toUpperCase()})
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
