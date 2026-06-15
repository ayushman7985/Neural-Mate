// Thin wrapper around the backend API. In development the base URL is empty so
// requests go through the Vite proxy (see vite.config.js). Set VITE_API_URL to
// point at a deployed backend in production.
const API_BASE = import.meta.env.VITE_API_URL || "";

async function request(path, options) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.detail) detail = data.detail;
    } catch {
      // Ignore JSON parse errors and use the default message.
    }
    throw new Error(detail);
  }

  return response.json();
}

export function newGame() {
  return request("/api/new-game", { method: "POST" });
}

export function requestAiMove({ fen, difficulty }) {
  return request("/api/ai-move", {
    method: "POST",
    body: JSON.stringify({ fen, difficulty }),
  });
}
