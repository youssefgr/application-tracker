import { Suspense } from "react";
import { ApplicationsDashboard } from "../components/ApplicationsDashboard";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-slate-500">
          Chargement du tableau…
        </div>
      }
    >
      <ApplicationsDashboard />
    </Suspense>
  );
}
