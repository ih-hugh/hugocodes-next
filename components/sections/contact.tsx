import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowUp02Icon,
  GithubIcon,
  Linkedin01Icon,
  Mail01Icon,
  NewTwitterIcon,
} from "@hugeicons/core-free-icons";
import { personalInfo } from "@/lib/resume-data";

const socialLinks = [
  { label: "LinkedIn", icon: Linkedin01Icon, url: personalInfo.linkedin },
  { label: "GitHub", icon: GithubIcon, url: personalInfo.github },
  { label: "X", icon: NewTwitterIcon, url: personalInfo.x },
];

export function Contact() {
  return (
    <footer className="site-width">
      <div className="section-layout">
        <h2 className="section-title">Contact</h2>
        <div>
          <p className="lead-copy">Want to talk about security engineering, coding agents or one of the games?</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
            <a href={`mailto:${personalInfo.email}`} className="action">
              <HugeiconsIcon icon={Mail01Icon} size={19} aria-hidden />
              {personalInfo.email}
            </a>
            <div className="flex flex-wrap gap-6">
              {socialLinks.map(({ label, icon, url }) => (
                <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="text-link">
                  <HugeiconsIcon icon={icon} size={18} aria-hidden />
                  {label}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 py-6 text-sm text-[var(--copy)]">
        <span>© {new Date().getFullYear()} {personalInfo.name}</span>
        <a href="#hero" className="text-link">Back to top <HugeiconsIcon icon={ArrowUp02Icon} size={17} aria-hidden /></a>
      </div>
    </footer>
  );
}
