import Image from "next/image";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown02Icon, ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { company, games, studioApps, studioUrl, tradeName } from "@/lib/studio";
import { cn } from "@/lib/utils";

function ExternalArrow() {
  return <HugeiconsIcon icon={ArrowUpRight01Icon} aria-hidden size={19} className="external-arrow shrink-0" />;
}

export function Projects() {
  return (
    <div className="studio-section">
      <div className="site-width">
        <div className="studio-heading flex flex-wrap items-center justify-between gap-x-6 gap-y-5">
          <h2>
            <a href={studioUrl} target="_blank" rel="noopener noreferrer" className="block">
              <Image
                src="/studio/bytfrontier.png"
                alt={tradeName}
                width={1332}
                height={234}
                className="w-56 sm:w-72"
                sizes="(min-width: 640px) 288px, 224px"
              />
            </a>
          </h2>
          <a href={studioUrl} target="_blank" rel="noopener noreferrer" className="text-link studio-visit">
            Visit studio <ExternalArrow />
          </a>
        </div>
        <p className="section-copy mt-5 max-w-[68ch]">
          I founded {company}, which does business as {tradeName}.
          We make and publish our own games, build apps for iPhone and the web,
          and develop AI agents for other teams.
        </p>
        <div className="mt-9 mb-5 flex items-center justify-between gap-3">
          <h3 className="catalog-title">Games <span>{games.length}</span></h3>
          <a href="#apps" className="text-link">
            Apps &amp; tools <HugeiconsIcon icon={ArrowDown02Icon} aria-hidden size={17} />
          </a>
        </div>
        <ul className="grid gap-x-5 gap-y-9 min-[550px]:grid-cols-2 lg:grid-cols-4">
          {games.map((game) => (
            <li key={game.name} className="min-w-0">
              <a className="game-link" href={game.url} target="_blank" rel="noopener noreferrer">
                <div className="game-art">
                  <Image
                    fill
                    unoptimized={game.image === "along-the-way.webp"}
                    sizes="(min-width: 1440px) 305px, (min-width: 1024px) 23vw, (min-width: 550px) 45vw, 92vw"
                    alt={game.alt}
                    src={`/studio/games/${game.image}`}
                    className={cn("object-cover", game.artClass)}
                  />
                </div>
                <div className="mt-4 flex items-center justify-between gap-1">
                  <h4 className="work-title">{game.name}</h4>
                  <ExternalArrow />
                </div>
                <p className="mt-2 grow text-[0.94rem] leading-relaxed text-[var(--copy)]">
                  {game.description}
                </p>
                <span className="status mt-3">{game.status}</span>
              </a>
            </li>
          ))}
        </ul>
        <section id="apps" aria-labelledby="app-title" className="mt-16 scroll-mt-7">
          <h3 id="app-title" className="catalog-title mb-5">Apps &amp; tools <span>{studioApps.length}</span></h3>
          <ul className="divide-y divide-white/15 border-y border-white/15">
            {studioApps.map((app) => (
              <li key={app.name}>
                <a className="app-link" href={app.url} target="_blank" rel="noopener noreferrer">
                  <Image
                    className="size-11 rounded-[0.65rem]"
                    src={`/studio/apps/${app.icon}`}
                    width={44}
                    height={44}
                    alt=""
                  />
                  <h4 className="work-title">{app.name}</h4>
                  <p className="text-[0.95rem] leading-relaxed text-[var(--copy)]">{app.description}</p>
                  <span className="status">{app.status}</span>
                  <ExternalArrow />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
