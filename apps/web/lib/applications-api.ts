import type {
  ApplicationStatus,
  ApplicationType,
  CreateApplicationDto,
  UpdateApplicationDto,
} from "@tracker/shared";

export type ApplicationItem = {
  id: string;
  company: string;
  roleTitle: string;
  type: ApplicationType;
  status: ApplicationStatus;
  url: string | null;
  salary: number | null;
  appliedAt: string;
  createdAt?: string;
  updatedAt?: string;
};

type ApiErrorBody = {
  message?: string | string[];
  errors?: Array<{ path?: string; message?: string }>;
};

export class ApiError extends Error {
  status: number;
  fieldErrors: Record<string, string>;

  constructor(
    message: string,
    status: number,
    fieldErrors: Record<string, string> = {}
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"
).replace(/\/$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new Error(
      `Impossible de joindre l'API (${API_BASE_URL}). Vérifie que pnpm dev:api tourne.`
    );
  }

  if (!response.ok) {
    let body: ApiErrorBody = {};
    try {
      body = (await response.json()) as ApiErrorBody;
    } catch {
      // Réponse non-JSON
    }

    const fieldErrors: Record<string, string> = {};
    if (Array.isArray(body.errors)) {
      for (const issue of body.errors) {
        if (issue.path && issue.message && !fieldErrors[issue.path]) {
          fieldErrors[issue.path] = issue.message;
        }
      }
    }

    const message = Array.isArray(body.message)
      ? body.message.join(", ")
      : body.message ?? `Erreur API (${response.status})`;

    throw new ApiError(message, response.status, fieldErrors);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function fetchApplications() {
  return request<ApplicationItem[]>("/applications");
}

export function createApplication(dto: CreateApplicationDto) {
  return request<ApplicationItem>("/applications", {
    method: "POST",
    body: JSON.stringify(dto),
  });
}

export function updateApplication(id: string, dto: UpdateApplicationDto) {
  return request<ApplicationItem>(`/applications/${id}`, {
    method: "PATCH",
    body: JSON.stringify(dto),
  });
}

export async function deleteApplication(id: string): Promise<void> {
  await request<unknown>(`/applications/${id}`, {
    method: "DELETE",
  });
}
