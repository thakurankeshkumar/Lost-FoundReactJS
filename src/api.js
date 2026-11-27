const configuredApiUrl = import.meta.env.PROD ? import.meta.env.VITE_API_URL || "" : "";
const API_BASE_URL = configuredApiUrl.replace(/\/+$/, "");

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  let body = options.body;

  if (body && typeof body === "object" && !(body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      body,
      credentials: "include",
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Could not reach the API. Check VITE_API_URL and the backend CORS_ORIGINS settings.",
        { cause: error }
      );
    }
    throw error;
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(
      response.ok
        ? "The API returned an unreadable response."
        : `The API request failed (${response.status}).`
    );
  }

  if (!response.ok || data?.success === false) {
    const error = new Error(data?.message || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }

  return data;
}

export function apiUrl(path) {
  return `${API_BASE_URL}${path}`;
}
