import { education } from "@/lib/resume-data";

export function Education() {
  return (
    <div className="site-width section-layout">
      <h2 className="section-title">Education</h2>
      <ul className="space-y-8">
        {education.map(({ institution, degree, year, location }) => (
          <li key={institution}>
            <p className="dates mb-2">{year} · {location}</p>
            <h3 className="work-title">{institution}</h3>
            <p className="mt-1 leading-relaxed text-[var(--copy)]">{degree}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
