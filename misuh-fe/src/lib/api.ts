const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

async function authHeaders(headers: Headers) {
  const { getAccessToken } = await import("./auth");
  const token = await getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
}

export const DEV_USER_ID = "00000000-0000-0000-0000-000000000001";

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  const headers = new Headers(options.headers || {});

  if (!headers.has("Content-Type") && options.body && typeof options.body === "string") {
    headers.set("Content-Type", "application/json");
  }

  // Provide X-User-ID for authenticated requests
  await authHeaders(headers);

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`API error ${res.status}: ${errorText}`);
  }

  if (res.status === 204) return undefined as T;
  const response = await res.json();
  return response && typeof response === "object" && "data" in response ? response.data as T : response as T;
}
