import { earlierJobs, recentJobs, type Job } from "@/lib/resume-data";

function Role({ job }: { job: Job }) {
  return (
    <li className="experience-entry">
      <p className="dates mb-3">
        {job.startDate} – {job.endDate ?? <span className="current">Present</span>}
      </p>
      <h3 className="text-xl leading-tight font-semibold tracking-tight sm:text-2xl">
        {job.company}
      </h3>
      <p className="mt-1.5 text-lg leading-snug font-medium text-[var(--mint)]">{job.title}</p>
      {job.description.map((text) => <p key={text} className="section-copy mt-3">{text}</p>)}
    </li>
  );
}

export function Timeline() {
  return (
    <div className="site-width section-layout">
      <h2 className="section-title">Experience</h2>
      <div>
        <ol>
          {recentJobs.map((job) => <Role key={job.id} job={job} />)}
        </ol>
        <details className="earlier">
          <summary>
            Earlier roles, 2014–2020
            <span aria-hidden="true" className="text-2xl text-[var(--mint)]" />
          </summary>
          <ol start={recentJobs.length + 1}>
            {earlierJobs.map((job) => <Role key={job.id} job={job} />)}
          </ol>
        </details>
      </div>
    </div>
  );
}
