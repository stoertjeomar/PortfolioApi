// Een fout met de HTTP-status erbij, zodat React 401, 403 en 404 kan herkennen
export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

// Eén plek voor alle verzoeken naar de API
export async function apiRequest(path, { body, ...options } = {}) {
  const request = {
    ...options,
    credentials: "include", // cookie (login) altijd meesturen
    headers: { ...options.headers },
  };

  // Is er data om te versturen? Maak er dan JSON van
  if (body !== undefined) {
    request.headers["Content-Type"] = "application/json";
    request.body = JSON.stringify(body);
  }

  const response = await fetch(`/api${path}`, request);

  // Mislukt? Gooi een ApiError met een duidelijke melding
  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    const meldingen = {
      400: "Controleer de invoer.",
      401: "Je bent niet ingelogd. Log eerst in.",
      403: "Je bent ingelogd, maar alleen een Editor of Admin mag dit.",
      404: "Niet gevonden.",
    };
    const melding = meldingen[response.status] ?? `Fout ${response.status}`;
    throw new ApiError(melding, response.status, details.errors);
  }

  // Lees de tekst; is die leeg (zoals bij 204 of een lege 200), geef dan null terug
  const tekst = await response.text();
  return tekst ? JSON.parse(tekst) : null;
}
