import { Suspense } from "react";
import {
  ApplicationsDashboard,
  type ApplicationItem,
} from "../components/ApplicationsDashboard";
const MOCK_APPLICATIONS: ApplicationItem[] = [
  {
    id: "1",
    company: "Studio Horizon",
    roleTitle: "Développeur Full-Stack Junior",
    type: "JOB",
    status: "INTERVIEW",
    appliedAt: "2026-12-18",
    url: "https://example.com/offre-1",
  },
  {
    id: "2",
    company: "Nova Cloud",
    roleTitle: "Ingénieur TypeScript / React",
    type: "JOB",
    status: "APPLIED",
    appliedAt: "2026-12-21",
    url: "https://example.com/offre-2",
  },
  {
    id: "3",
    company: "École Numérique Paris",
    roleTitle: "Master Data & IA (rentrée 2027)",
    type: "MASTER",
    status: "INTERVIEW",
    appliedAt: "2026-12-10",
  },
  {
    id: "4",
    company: "Alpha Systems",
    roleTitle: "Full-Stack Node.js / Next.js",
    type: "JOB",
    status: "TO_APPLY",
    appliedAt: "2026-12-24",
    url: "https://example.com/offre-4",
  },
  {
    id: "5",
    company: "Beta Tech",
    roleTitle: "Software Engineer Junior",
    type: "JOB",
    status: "OFFER",
    appliedAt: "2026-12-03",
  },
];
export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-slate-500">
          Chargement du tableau…
        </div>
      }
    >
      <ApplicationsDashboard initialApplications={MOCK_APPLICATIONS} />
    </Suspense>
  );
}