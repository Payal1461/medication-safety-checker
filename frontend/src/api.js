const BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

async function call(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Server error (${res.status})`);
  return res.json();
}

export const getConditions = () => call("/conditions");
export const normalize = (medicines) => call("/normalize", { medicines });
export const getQuestions = (payload) => call("/questions", payload);
export const runCheck = (payload) => call("/check", payload);
