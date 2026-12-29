import { Hero } from "@/components/sections/hero";
import { About } from "@/components/sections/about";
import { Projects } from "@/components/sections/projects";
import { Timeline } from "@/components/sections/timeline";
import { Skills } from "@/components/sections/skills";
import { Education } from "@/components/sections/education";
import { Contact } from "@/components/sections/contact";
import { Ascent } from "@/components/visuals/ascent";
import { personalInfo } from "@/lib/resume-data";
import { company, studioUrl, tradeName } from "@/lib/studio";

const profile = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  mainEntity: {
    "@type": "Person",
    "@id": `${personalInfo.website}/#profile`,
    name: personalInfo.name,
    url: personalInfo.website,
    jobTitle: personalInfo.title,
    sameAs: [personalInfo.linkedin, personalInfo.github, personalInfo.x],
    worksFor: [
      { "@type": "Organization", name: personalInfo.employer },
      {
        "@type": "Organization",
        name: tradeName,
        legalName: company,
        url: studioUrl,
        founder: { "@id": `${personalInfo.website}/#profile` },
      },
    ],
  },
};

export default function Page() {
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profile).replace(/</g, "\\u003c") }}
      />
      <a className="skip-link" href="#profile">Skip to content</a>
      <section id="hero"><Hero /></section>
      <section id="projects"><Projects /></section>
      <div className="profile-sections">
        <Ascent />
        <div className="profile-copy">
          <section id="about"><About /></section>
          <section id="experience"><Timeline /></section>
          <section id="skills"><Skills /></section>
          <section id="education"><Education /></section>
          <div id="contact"><Contact /></div>
        </div>
      </div>
    </main>
  );
}
