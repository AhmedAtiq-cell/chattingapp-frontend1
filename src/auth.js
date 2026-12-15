const KEY = "chat-auth";

export function getAuth() {
  try {
    const a = JSON.parse(localStorage.getItem(KEY));
    return a?.token && a?.username ? a : null;
  } catch {
    return null;
  }
}

export function saveAuth(token, username) {
  localStorage.setItem(KEY, JSON.stringify({ token, username }));
}

export function clearAuth() {
  localStorage.removeItem(KEY);
  sessionStorage.removeItem("chat-room");
}
