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

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export async function fetchHealthStatus(signal?: AbortSignal): Promise<HealthPayload> {
  const response = await fetch(`${API_BASE_URL}/api/v1/health`, {
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`);
  }

  return (await response.json()) as HealthPayload;
}
