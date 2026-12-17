/** Central FastAPI client for THOMU Life OS. */

export interface HealthPayload {
  status: string;
  service: string;
  version: string;
  stage: string;
  environment: string;
  timestamp: string;
  database: string;
  ai_gateway: string;
}

export interface ApiUser {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
}

export interface ApiWorkspace {
  id: string;
  name: string;
  slug: string;
  workspace_type: "personal" | "business" | "team" | string;
  role: string;
  created_at: string;
}

export interface AuthResponse {
  access_token?: string | null;
  token_type?: string;
  expires_at?: string | null;
  user: ApiUser;
  workspaces: ApiWorkspace[];
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { workspaceId?: string | null } = {}
): Promise<T> {
  const { workspaceId, headers, ...rest } = options;
  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has("Content-Type") && rest.body && !(rest.body instanceof FormData)) {
    mergedHeaders.set("Content-Type", "application/json");
  }
  if (workspaceId) {
    mergedHeaders.set("X-Workspace-Id", workspaceId);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: mergedHeaders,
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status} ${response.statusText}`;
    try {
      const errBody = (await response.json()) as { detail?: string };
      if (errBody?.detail) detail = errBody.detail;
    } catch {
      // keep default status text
    }
    throw new ApiError(response.status, detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export async function fetchHealthStatus(signal?: AbortSignal): Promise<HealthPayload> {
  return apiFetch<HealthPayload>("/api/v1/health", { signal });
}

export const authApi = {
  register(payload: { email: string; full_name: string; password: string }) {
    return apiFetch<AuthResponse>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  login(payload: { email: string; password: string }) {
    return apiFetch<AuthResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  logout() {
    return apiFetch<{ status: string }>("/api/v1/auth/logout", {
      method: "POST",
    });
  },
  me() {
    return apiFetch<AuthResponse>("/api/v1/auth/me");
  },
};

export const workspacesApi = {
  list() {
    return apiFetch<ApiWorkspace[]>("/api/v1/workspaces");
  },
  create(payload: { name: string; workspace_type: "personal" | "business" | "team" }) {
    return apiFetch<ApiWorkspace>("/api/v1/workspaces", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
