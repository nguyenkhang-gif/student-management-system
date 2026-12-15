import "server-only";

const TIMEOUT_MS = 10_000;

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; kind: "http"; status: number; message: string; errors: string[] }
  | { ok: false; kind: "unreachable" };

export interface ApiRequest {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  accessToken?: string;
}

export async function callApi<T>(
  path: string,
  { method = "GET", body, accessToken }: ApiRequest = {},
): Promise<ApiResult<T>> {
  const baseUrl = process.env.API_URL;
  if (!baseUrl) throw new Error("API_URL is not set");

  const headers = new Headers({ Accept: "application/json" });
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  let response: Response;
  let text: string;
  // A successful answer that is not JSON does not come from the API, so it counts as unreachable.
  try {
    response = await fetch(new URL(path, baseUrl), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    text = await response.text();
    // Some endpoints answer 204 with no body.
    if (response.ok) return { ok: true, data: (text ? JSON.parse(text) : undefined) as T };
  } catch {
    return { ok: false, kind: "unreachable" };
  }

  const error = parseError(text);
  return {
    ok: false,
    kind: "http",
    status: response.status,
    message: error.message ?? response.statusText,
    errors: error.errors ?? [],
  };
}

// A gateway in front of the API may answer with HTML instead of the API's JSON error.
function parseError(text: string): { message?: string; errors?: string[] } {
  try {
    return JSON.parse(text) ?? {};
  } catch {
    return {};
  }
}
