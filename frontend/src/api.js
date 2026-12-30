export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export async function apiRequest(path, { method = "GET", body, headers = {} } = {}) {
  const isFormData = body instanceof FormData;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: "include",
    headers: {
      ...(body && !isFormData ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body:
      body == null
        ? undefined
        : isFormData
          ? body
          : JSON.stringify(body),
  });

  let result = null;

  try {
    result = await response.json();
  } catch {
    // The response may have no JSON body.
  }

  if (!response.ok) {
    const error = new Error(result?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.code = result?.code;
    error.retryAfterSeconds = result?.retryAfterSeconds;
    error.scope = result?.scope;
    throw error;
  }

  return result;
}
