import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { earlierJobs, personalInfo, recentJobs, resumeUrls } from "./resume-data";
import { company, games, studioApps, tradeName } from "./studio";

const resume = readFileSync("docs/resumes/HugoCedanoSE2026_TXT.txt", "utf8");

describe("Public portfolio", () => {
  it("keeps the two Truist roles distinct and lists only current roles as present", () => {
    const history = [...recentJobs, ...earlierJobs];
    const current = history.filter((job) => !job.endDate);
    expect(current.map((job) => job.company)).toEqual([
      personalInfo.employer,
      `${company} d/b/a ${tradeName}`,
    ]);
    expect(current[0].title).toBe(personalInfo.title);
    expect(history.find((job) => job.id === "truist")?.endDate).toBe("May 2022");
    expect(history.find((job) => job.id === "goods-services")?.endDate).toBe("October 2026");
  });

  it("matches each employment period and title to the text résumé", () => {
    for (const job of [...recentJobs, ...earlierJobs]) {
      const dates = `${job.startDate} - ${job.endDate ?? "Present"}`;
      const [employer, title] = resume.split(`${dates}\n`)[1].split("\n");
      expect(employer).toContain(job.company);
      expect(title).toBe(job.title);
    }
  });

  it("serves both downloadable résumé formats from the site", () => {
    const pdf = readFileSync(join("public", resumeUrls.pdf));
    const word = readFileSync(join("public", resumeUrls.docx));
    expect(pdf.toString("ascii", 0, 5)).toBe("%PDF-");
    expect(word.toString("ascii", 0, 4)).toBe("PK\x03\x04");
  });

  it("provides artwork and a distinct HTTPS destination for every studio title", () => {
    const catalog = [...games, ...studioApps];
    expect(new Set(catalog.map((entry) => entry.url)).size).toBe(catalog.length);
    for (const entry of catalog) {
      const file = "image" in entry ? `games/${entry.image}` : `apps/${entry.icon}`;
      expect(statSync(join("public/studio", file)).size).toBeGreaterThan(0);
      expect(new URL(entry.url).protocol).toBe("https:");
      expect(resume).toContain(`${entry.name} - ${entry.url}`);
    }
  });
});
