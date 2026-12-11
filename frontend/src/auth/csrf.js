// GET /api/security/csrf: haalt een CSRF-token op.
// Nodig bij elke POST, PUT en DELETE.
export async function haalCsrfToken() {
  const response = await fetch("/api/security/csrf");
  if (!response.ok) throw new Error("Beveiligingstoken ophalen mislukt.");
  const data = await response.json();
  return data.token;
}