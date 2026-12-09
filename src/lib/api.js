// One place that talks to the server (server/api.js). Always resolves: { ...data } or { error, status }.
// "error" is an English message that the pages translate with t().
export async function api(path, { method = "POST", body } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin", // sends the login cookie
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    return { error: "Cannot reach the server. Check your connection and try again.", status: 0 };
  }
  let data = {};
  try { data = await res.json(); } catch (e) { /* empty or non-JSON body */ }
  if (!res.ok) return { ...data, error: data.error || "Something went wrong. Please try again.", status: res.status };
  return data;
}
