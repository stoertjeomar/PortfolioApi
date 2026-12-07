import { useState } from "react";

export default function ProjectForm({ project, onSave, onCancel }) {
  // Bij wijzigen: begin met de bestaande waarden; bij nieuw: leeg
  const [titel, setTitel] = useState(project?.titel ?? "");
  const [beschrijving, setBeschrijving] = useState(project?.beschrijving ?? "");
  const [categorie, setCategorie] = useState(project?.categorie ?? "");
  const [gitHubUrl, setGitHubUrl] = useState(project?.gitHubUrl ?? "");
  const [datum, setDatum] = useState(project?.datum?.slice(0, 10) ?? "");
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();

    // Eerst zelf controleren (de API controleert daarna ook)
    const fouten = [];
    if (titel.trim() === "") fouten.push("Titel is verplicht.");
    if (titel.length > 100)
      fouten.push("Titel mag maximaal 100 tekens hebben.");
    if (beschrijving.trim() === "") fouten.push("Beschrijving is verplicht.");
    if (categorie.trim() === "") fouten.push("Categorie is verplicht.");
    if (!gitHubUrl.startsWith("http"))
      fouten.push("De GitHub-link moet met http beginnen.");
    if (datum === "") fouten.push("Datum is verplicht.");
    if (fouten.length > 0) {
      setErrors(fouten);
      return; // niet versturen
    }

    setBusy(true);
    setErrors([]);
    try {
      await onSave({
        titel: titel.trim(),
        beschrijving,
        categorie,
        gitHubUrl,
        datum,
      });
    } catch (err) {
      // Fouten van de API tonen (bijv. 400 met veldfouten, of 403)
      const lijst = Object.values(err.errors ?? {}).flat();
      setErrors(lijst.length ? lijst : [err.message]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="kaart">
      <h3>{project ? "Project wijzigen" : "Nieuw project"}</h3>

      <label htmlFor="project-titel">Titel</label>
      <input
        id="project-titel"
        value={titel}
        onChange={(e) => setTitel(e.target.value)}
      />

      <label htmlFor="project-beschrijving">Beschrijving</label>
      <textarea
        id="project-beschrijving"
        value={beschrijving}
        onChange={(e) => setBeschrijving(e.target.value)}
      />

      <label htmlFor="project-categorie">Categorie</label>
      <input
        id="project-categorie"
        value={categorie}
        onChange={(e) => setCategorie(e.target.value)}
      />

      <label htmlFor="project-github">GitHub-link</label>
      <input
        id="project-github"
        type="url"
        value={gitHubUrl}
        onChange={(e) => setGitHubUrl(e.target.value)}
      />

      <label htmlFor="project-datum">Datum</label>
      <input
        id="project-datum"
        type="date"
        value={datum}
        onChange={(e) => setDatum(e.target.value)}
      />

      {errors.length > 0 && (
        <ul role="alert">
          {errors.map((fout) => (
            <li key={fout}>{fout}</li>
          ))}
        </ul>
      )}

      <button disabled={busy}>{busy ? "Bezig…" : "Opslaan"}</button>
      <button type="button" onClick={onCancel}>
        Annuleren
      </button>
    </form>
  );
}
