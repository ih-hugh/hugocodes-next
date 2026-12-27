import { company, tradeName } from "./studio";

export const personalInfo = {
  name: "Hugo Cedano",
  employer: "Truist",
  title: "Lead Cryptographic Software Engineer / Enterprise Architect",
  location: "Hollywood, Florida",
  email: "hugoce17@gmail.com",
  website: "https://www.hugocodes.com",
  linkedin: "https://linkedin.com/in/hceda17",
  github: "https://github.com/ih-hugh",
  x: "https://x.com/hugocoded",
};

export const resumeUrls = {
  pdf: "/resumes/HugoCedanoSE2026.pdf",
  docx: "/resumes/HugoCedanoSE2026.docx",
};

export interface Job {
  id: string;
  company: string;
  title: string;
  startDate: string;
  endDate?: string;
  description: string[];
}

export const recentJobs: Job[] = [
  {
    id: "truist-security",
    company: personalInfo.employer,
    title: personalInfo.title,
    startDate: "Late October 2026",
    description: [
      "I’m a senior individual contributor on Truist’s Security Engineering team, focused on cryptographic software and enterprise architecture.",
      "I help the team use AI-assisted workflows, including autonomous coding agents like Devin, to design, build and ship secure systems.",
    ],
  },
  {
    id: "frontier-tech",
    company: `${company} d/b/a ${tradeName}`,
    title: "Founder",
    startDate: "November 2023",
    description: [
      "In December 2026, we registered BytFrontier as the company’s trade name in Florida. I lead development and publishing for our games, from arcade basketball in Ballout Pixel HD to falling-sand puzzles in Sandseam.",
      "I also build and operate software for the web and iPhone, including Iris, MacroCrafter and Frontier Terminal.",
    ],
  },
  {
    id: "goods-services",
    company: "Goods & Services",
    title: "Staff Software Engineer",
    startDate: "May 2022",
    endDate: "October 2026",
    description: [
      "Built Vue applications and ColdFusion services for a risk management and insurance platform. Delivered reporting dashboards, automated PDF reports and email delivery.",
      "Built RISKIE, an AI assistant with streaming chat, source citations and role-based access, using WebSockets and AWS Bedrock.",
      "Moved the build to parallel pnpm workspaces and led accessibility improvements across the platform, including keyboard navigation, focus management and native dialogs.",
    ],
  },
  {
    id: "truist",
    company: "Truist Bank",
    title: "JavaScript Developer",
    startDate: "October 2020",
    endDate: "May 2022",
    description: [
      "Worked on Truist’s Cryptography as a Service platform. Built parts of the Nuxt and Vue web app, a TypeScript GraphQL API and a Node.js command-line tool.",
    ],
  },
];

export const earlierJobs: Job[] = [
  {
    id: "rms",
    company: "Risk Management Solutions Inc.",
    title: "Front End Developer",
    startDate: "October 2018",
    endDate: "September 2020",
    description: [
      "Contributed to a Stencil component library and a treaty underwriting application built with TypeScript, Vue and Nuxt. Maintained a React and CoffeeScript application and its tests.",
    ],
  },
  {
    id: "classwallet",
    company: "ClassWallet",
    title: "Software Developer",
    startDate: "June 2018",
    endDate: "September 2018",
    description: [
      "Built an e-commerce application with React, Redux, Node.js and MongoDB. Wrote automated tests and reporting scripts and deployed with Docker.",
    ],
  },
  {
    id: "smart-monkeys",
    company: "Smart Monkeys Inc.",
    title: "Software Developer",
    startDate: "February 2017",
    endDate: "February 2018",
    description: [
      "Migrated about 80% of the ISAAC platform’s web application from Blaze to React and built new interfaces on top of Meteor, Node.js and MongoDB.",
    ],
  },
  {
    id: "callpal",
    company: "CALLPAL, LLC",
    title: "Software Engineer",
    startDate: "June 2016",
    endDate: "December 2016",
    description: [
      "Built Node.js APIs and charts for analytics, scheduled background jobs and migrated data from MySQL to Couchbase.",
    ],
  },
  {
    id: "freelance-2015",
    company: "Freelance",
    title: "Full Stack Developer",
    startDate: "October 2015",
    endDate: "January 2016",
    description: [
      "Built single-page applications and REST APIs for local clients with React, Meteor, Node.js and MongoDB.",
    ],
  },
  {
    id: "sapient",
    company: "SapientRazorfish Miami",
    title: "Front End Developer",
    startDate: "March 2015",
    endDate: "August 2015",
    description: [
      "Turned designs into web pages for Dodge and the Moment of Yes sweepstakes using HTML, CSS, JavaScript and Interwoven CMS.",
    ],
  },
  {
    id: "freelance-2014",
    company: "Freelance",
    title: "Full Stack Developer",
    startDate: "November 2014",
    endDate: "January 2015",
    description: [
      "Built a service business’s website and customer inquiry form with Node.js, Express and JavaScript.",
    ],
  },
];

export const skills = [
  {
    category: "Security & architecture",
    tools: "Cryptographic software, enterprise architecture, role-based access control, OAuth",
  },
  {
    category: "AI-assisted engineering",
    tools: "Autonomous coding agents, Devin, agent integrations, Amazon Bedrock",
  },
  {
    category: "Games & mobile",
    tools: "Godot, Three.js, SwiftUI, SpriteKit, React Native, Expo",
  },
  {
    category: "Web interfaces",
    tools: "TypeScript, React, Next.js, Vue, Nuxt, HTML, CSS, Sass, WCAG, ARIA",
  },
  {
    category: "APIs & data",
    tools: "Node.js, Express, NestJS, ColdFusion, REST, GraphQL, PostgreSQL, MySQL, MongoDB, Couchbase",
  },
  {
    category: "Cloud & delivery",
    tools: "AWS, Docker, Supabase, Vercel, GitHub Actions, test-driven development, Playwright",
  },
];

export const education = [
  {
    institution: "Florida International University",
    degree: "Bachelor of Science in Computer Science",
    location: "Miami, FL",
    year: 2015,
  },
  {
    institution: "Miami Dade College North Campus",
    degree: "Associate of Arts in Computer Science",
    location: "Westview, FL",
    year: 2012,
  },
];
