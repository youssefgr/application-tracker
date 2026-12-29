"use client";

import { useEffect, useState, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ApplicationStatusSchema,
  ApplicationTypeSchema,
  CreateApplicationSchema,
  type ApplicationStatus,
  type ApplicationType,
} from "@tracker/shared";
import {
  ApiError,
  createApplication,
  deleteApplication,
  fetchApplications,
  updateApplication,
  type ApplicationItem,
} from "@/lib/applications-api";

const STATUS_LIST: ApplicationStatus[] = [
  "TO_APPLY",
  "APPLIED",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
];

const STATUS_BADGES: Record<
  ApplicationStatus,
  { label: string; className: string }
> = {
  TO_APPLY: { label: "À postuler", className: "bg-slate-100 text-slate-700" },
  APPLIED: { label: "Envoyée", className: "bg-blue-100 text-blue-700" },
  INTERVIEW: { label: "Entretien", className: "bg-amber-100 text-amber-800" },
  OFFER: { label: "Offre", className: "bg-emerald-100 text-emerald-700" },
  REJECTED: { label: "Refusée", className: "bg-rose-100 text-rose-700" },
};

const TYPE_LABELS: Record<ApplicationType, string> = {
  JOB: "Emploi",
  MASTER: "Master",
};

const EMPTY_FORM = {
  company: "",
  roleTitle: "",
  type: "JOB" as ApplicationType,
  status: "TO_APPLY" as ApplicationStatus,
  url: "",
  salary: "",
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR");
}

export function ApplicationsDashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Lecture & validation Zod des filtres présents dans l'URL
  const parsedStatus = ApplicationStatusSchema.safeParse(
    searchParams.get("status")
  );
  const statusFilter: ApplicationStatus | "ALL" = parsedStatus.success
    ? parsedStatus.data
    : "ALL";

  const parsedType = ApplicationTypeSchema.safeParse(searchParams.get("type"));
  const typeFilter: ApplicationType | "ALL" = parsedType.success
    ? parsedType.data
    : "ALL";

  // État local pour la saisie fluide + synchro dans l'URL
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetchApplications()
      .then((data) => {
        if (!cancelled) {
          setApplications(data);
          setLoadError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Impossible de charger les candidatures."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  function handleRetry() {
    setIsLoading(true);
    setLoadError(null);
    setReloadToken((n) => n + 1);
  }

  function updateUrlParam(key: "q" | "status" | "type", value: string) {
    const params = new URLSearchParams(searchParams.toString());
    const cleaned = value.trim();
    if (!cleaned || cleaned === "ALL") {
      params.delete(key);
    } else {
      params.set(key, cleaned);
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function resetFilters() {
    setSearch("");
    router.replace(pathname, { scroll: false });
  }

  async function handleStatusChange(id: string, nextValue: string) {
    const parsed = ApplicationStatusSchema.safeParse(nextValue);
    if (!parsed.success) return;

    setUpdatingId(id);
    setActionError(null);

    try {
      const updated = await updateApplication(id, { status: parsed.data });
      setApplications((prev) =>
        prev.map((app) => (app.id === id ? updated : app))
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Impossible de mettre à jour le statut."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(app: ApplicationItem) {
    if (!window.confirm(`Supprimer la candidature ${app.company} ?`)) return;

    setDeletingId(app.id);
    setActionError(null);

    try {
      await deleteApplication(app.id);
      setApplications((prev) => prev.filter((item) => item.id !== app.id));
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Impossible de supprimer la candidature."
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    const rawData = {
      company: form.company,
      roleTitle: form.roleTitle,
      type: form.type,
      status: form.status,
      url: form.url.trim(),
      salary: form.salary.trim() === "" ? null : Number(form.salary),
    };

    const result = CreateApplicationSchema.safeParse(rawData);

    if (!result.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string" && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      }
      setErrors(nextErrors);
      setSubmitError(null);
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    setSubmitError(null);

    try {
      const created = await createApplication(result.data);
      setApplications((prev) => [created, ...prev]);
      setForm(EMPTY_FORM);
      setIsFormOpen(false);
    } catch (err) {
      if (err instanceof ApiError) {
        if (Object.keys(err.fieldErrors).length > 0) {
          setErrors(err.fieldErrors);
        }
        setSubmitError(err.message);
      } else {
        setSubmitError(
          err instanceof Error
            ? err.message
            : "Impossible d'enregistrer la candidature."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  // Filtrage combiné (recherche + type + statut)
  const normalizedQuery = search.trim().toLowerCase();
  const filteredApplications = applications.filter((app) => {
    const matchesStatus =
      statusFilter === "ALL" || app.status === statusFilter;
    const matchesType = typeFilter === "ALL" || app.type === typeFilter;
    const matchesQuery =
      normalizedQuery === "" ||
      app.company.toLowerCase().includes(normalizedQuery) ||
      app.roleTitle.toLowerCase().includes(normalizedQuery);

    return matchesStatus && matchesType && matchesQuery;
  });

  const hasActiveFilters =
    normalizedQuery !== "" || statusFilter !== "ALL" || typeFilter !== "ALL";

  // Compteurs globaux (sur toutes les candidatures, hors filtres)
  const totalCount = applications.length;
  const activeCount = applications.filter(
    (app) => app.status === "APPLIED" || app.status === "INTERVIEW"
  ).length;
  const interviewCount = applications.filter(
    (app) => app.status === "INTERVIEW"
  ).length;
  const offerCount = applications.filter(
    (app) => app.status === "OFFER"
  ).length;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Application Tracker
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Suivi centralisé de tes candidatures Emploi et Master.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsFormOpen((open) => !open);
              setErrors({});
              setSubmitError(null);
            }}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-teal-800"
          >
            {isFormOpen ? "Fermer" : "+ Ajouter une candidature"}
          </button>
        </header>

        {isFormOpen && (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="mb-4 text-lg font-semibold">Nouvelle candidature</h2>

            {submitError && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                {submitError}
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Organisation *
                </label>
                <input
                  type="text"
                  value={form.company}
                  onChange={(e) =>
                    setForm({ ...form, company: e.target.value })
                  }
                  placeholder="Ex: Nova Cloud"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
                {errors.company && (
                  <p className="mt-1 text-xs text-rose-600">{errors.company}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Poste / Programme *
                </label>
                <input
                  type="text"
                  value={form.roleTitle}
                  onChange={(e) =>
                    setForm({ ...form, roleTitle: e.target.value })
                  }
                  placeholder="Ex: Développeur Full-Stack Junior"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
                {errors.roleTitle && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.roleTitle}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Type
                </label>
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      type: e.target.value as ApplicationType,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                >
                  <option value="JOB">Emploi</option>
                  <option value="MASTER">Master</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Statut
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as ApplicationStatus,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                >
                  {STATUS_LIST.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_BADGES[status].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Lien de l&apos;offre (optionnel)
                </label>
                <input
                  type="url"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
                {errors.url && (
                  <p className="mt-1 text-xs text-rose-600">{errors.url}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Salaire annuel (optionnel)
                </label>
                <input
                  type="number"
                  value={form.salary}
                  onChange={(e) => setForm({ ...form, salary: e.target.value })}
                  placeholder="Ex: 38000"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
                {errors.salary && (
                  <p className="mt-1 text-xs text-rose-600">{errors.salary}</p>
                )}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setForm(EMPTY_FORM);
                  setErrors({});
                  setSubmitError(null);
                  setIsFormOpen(false);
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {isSubmitting ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          </form>
        )}

        <section className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase text-slate-500">Total</p>
            <p className="mt-2 text-2xl font-bold">{totalCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase text-slate-500">
              En cours
            </p>
            <p className="mt-2 text-2xl font-bold text-blue-700">
              {activeCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase text-slate-500">
              Entretiens
            </p>
            <p className="mt-2 text-2xl font-bold text-amber-700">
              {interviewCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase text-slate-500">
              Offres
            </p>
            <p className="mt-2 text-2xl font-bold text-emerald-700">
              {offerCount}
            </p>
          </div>
        </section>

        {actionError && (
          <div className="mb-4 flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="ml-4 text-xs font-medium underline"
            >
              Fermer
            </button>
          </div>
        )}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 md:flex-row md:items-center md:justify-between">
            <h2 className="text-lg font-semibold">
              Mes candidatures{" "}
              <span className="text-sm font-normal text-slate-500">
                ({filteredApplications.length} / {totalCount})
              </span>
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                aria-label="Rechercher une candidature"
                value={search}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearch(val);
                  updateUrlParam("q", val);
                }}
                placeholder="Rechercher..."
                className="w-48 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
              />

              <select
                aria-label="Filtrer par type"
                value={typeFilter}
                onChange={(e) => updateUrlParam("type", e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
              >
                <option value="ALL">Tous types</option>
                <option value="JOB">Emploi</option>
                <option value="MASTER">Master</option>
              </select>

              <select
                aria-label="Filtrer par statut"
                value={statusFilter}
                onChange={(e) => updateUrlParam("status", e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
              >
                <option value="ALL">Tous statuts</option>
                {STATUS_LIST.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_BADGES[status].label}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-teal-700 hover:bg-teal-50"
                >
                  Réinitialiser
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-medium">Organisation</th>
                  <th className="px-6 py-3 font-medium">Poste / Programme</th>
                  <th className="px-6 py-3 font-medium">Type</th>
                  <th className="px-6 py-3 font-medium">Statut</th>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium">Lien</th>
                  <th className="px-6 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {isLoading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-10 text-center text-sm text-slate-500"
                    >
                      Chargement des candidatures…
                    </td>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-sm">
                      <p className="text-rose-600">{loadError}</p>
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="mt-3 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Réessayer
                      </button>
                    </td>
                  </tr>
                ) : filteredApplications.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-10 text-center text-sm text-slate-500"
                    >
                      {applications.length === 0
                        ? "Aucune candidature enregistrée pour le moment."
                        : "Aucune candidature ne correspond à tes filtres."}
                    </td>
                  </tr>
                ) : (
                  filteredApplications.map((app) => {
                    const badge = STATUS_BADGES[app.status];
                    const isBusy =
                      updatingId === app.id || deletingId === app.id;
                    return (
                      <tr key={app.id} className="hover:bg-slate-50">
                        <td className="px-6 py-4 font-medium">{app.company}</td>
                        <td className="px-6 py-4 text-slate-700">
                          <div>{app.roleTitle}</div>
                          {app.salary != null && (
                            <div className="text-xs text-slate-500">
                              {app.salary.toLocaleString("fr-FR")} / an
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {TYPE_LABELS[app.type]}
                        </td>
                        <td className="px-6 py-4">
                          <select
                            aria-label={`Statut de ${app.company}`}
                            value={app.status}
                            disabled={isBusy}
                            onChange={(e) =>
                              handleStatusChange(app.id, e.target.value)
                            }
                            className={`cursor-pointer rounded-full border-0 px-2.5 py-1 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-60 ${badge.className}`}
                          >
                            {STATUS_LIST.map((status) => (
                              <option
                                key={status}
                                value={status}
                                className="bg-white text-slate-900"
                              >
                                {STATUS_BADGES[status].label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-6 py-4 text-slate-500">
                          {formatDate(app.appliedAt)}
                        </td>
                        <td className="px-6 py-4">
                          {app.url ? (
                            <a
                              href={app.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-teal-700 hover:underline"
                            >
                              Voir
                            </a>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(app)}
                            className="text-xs font-medium text-rose-600 hover:underline disabled:opacity-50"
                          >
                            {deletingId === app.id
                              ? "Suppression..."
                              : "Supprimer"}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
