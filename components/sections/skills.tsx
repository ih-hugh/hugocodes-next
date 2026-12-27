import { skills } from "@/lib/resume-data";

export function Skills() {
  return (
    <div className="site-width section-layout">
      <h2 className="section-title">Skills</h2>
      <dl className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
        {skills.map(({ category, tools }) => (
          <div key={category}>
            <dt className="work-title">{category}</dt>
            <dd className="mt-2 leading-relaxed text-[var(--copy)]">{tools}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
