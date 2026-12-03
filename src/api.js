import { SERVER_URL } from "./config";

// Small helper for talking to the server's REST API.
// Throws an Error whose message is safe to show to the user.
export async function api(path, { method = "GET", body, token } = {}) {
  let res;
  try {
    res = await fetch(`${SERVER_URL}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(
      new Error("Can't reach the server. Check your connection and try again."),
      { status: 0 }
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(data.error || "Something went wrong."), {
      status: res.status,
    });
  }
  return data;
}
