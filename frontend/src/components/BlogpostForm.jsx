import { useState } from "react";

export default function BlogpostForm({ blogpost, onSave, onCancel }) {
  const [titel, setTitel] = useState(blogpost?.titel ?? "");
  const [inhoud, setInhoud] = useState(blogpost?.inhoud ?? "");
  const [publicatiedatum, setPublicatiedatum] = useState(
    blogpost?.publicatiedatum?.slice(0, 10) ?? "",
  );
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();

    const fouten = [];
    if (titel.trim() === "") fouten.push("Titel is verplicht.");
    if (titel.length > 100)
      fouten.push("Titel mag maximaal 100 tekens hebben.");
    if (inhoud.trim() === "") fouten.push("Inhoud is verplicht.");
    if (publicatiedatum === "") fouten.push("Publicatiedatum is verplicht.");
    if (fouten.length > 0) {
      setErrors(fouten);
      return;
    }

    setBusy(true);
    setErrors([]);
    try {
      await onSave({ titel: titel.trim(), inhoud, publicatiedatum });
    } catch (err) {
      const lijst = Object.values(err.errors ?? {}).flat();
      setErrors(lijst.length ? lijst : [err.message]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="kaart">
      <h3>{blogpost ? "Blogpost wijzigen" : "Nieuwe blogpost"}</h3>

      <label htmlFor="blogpost-titel">Titel</label>
      <input
        id="blogpost-titel"
        value={titel}
        onChange={(e) => setTitel(e.target.value)}
      />

      <label htmlFor="blogpost-inhoud">Inhoud</label>
      <textarea
        id="blogpost-inhoud"
        rows="6"
        value={inhoud}
        onChange={(e) => setInhoud(e.target.value)}
      />

      <label htmlFor="blogpost-datum">Publicatiedatum</label>
      <input
        id="blogpost-datum"
        type="date"
        value={publicatiedatum}
        onChange={(e) => setPublicatiedatum(e.target.value)}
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
