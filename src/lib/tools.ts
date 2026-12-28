export interface CareerTool {
  id: "chat" | "resume" | "roadmap" | "cover-letter";
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
  badge: string;
}

export const CAREER_TOOLS: CareerTool[] = [
  {
    id: "chat",
    title: "AI Career Q&A Chat",
    description:
      "Ask career questions about roles, interview prep, skill transitions, and job search strategy.",
    ctaLabel: "Ask Now",
    href: "/chat",
    badge: "Conversational",
  },
  {
    id: "resume",
    title: "AI Resume Analyzer",
    description:
      "Upload a PDF resume for rubric-based scoring, section feedback, strengths, and suggested edits.",
    ctaLabel: "Analyze Now",
    href: "/resume",
    badge: "PDF Rubric",
  },
  {
    id: "roadmap",
    title: "Career Roadmap Generator",
    description:
      "Build a visual milestone roadmap tailored to your target role, current skills, and weekly hours.",
    ctaLabel: "Generate Now",
    href: "/roadmap",
    badge: "Visual Graph",
  },
  {
    id: "cover-letter",
    title: "Cover Letter Generator",
    description:
      "Draft an editable cover letter grounded strictly in your real experience and the job description.",
    ctaLabel: "Create Now",
    href: "/cover-letter",
    badge: "Grounded Draft",
  },
];
