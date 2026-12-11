import { useEffect, useState } from "react";
import ProjectCard from "../components/ProjectCard.jsx";
import ProjectForm from "../components/ProjectForm.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { haalCsrfToken } from "../auth/csrf.js";

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [status, setStatus] = useState("loading"); // loading, empty, success of error
  const [error, setError] = useState("");
  const [message, setMessage] = useState(""); // uitkomst van een actie
  const [editing, setEditing] = useState(undefined); // undefined = dicht, null = nieuw, project = wijzigen
  const [actionError, setActionError] = useState(""); // fout bij opslaan of verwijderen
  const { canEdit, user } = useAuth();

  // GET /api/projects: alle projecten ophalen
  async function loadProjects(signal) {
    const response = await fetch("/api/projects", { signal });
    if (!response.ok) throw new Error(`Ophalen mislukt (${response.status})`);
    const data = await response.json();
    setProjects(data);
    setStatus(data.length ? "success" : "empty");
  }

  useEffect(() => {
    const controller = new AbortController();
    loadProjects(controller.signal).catch((err) => {
      if (err.name !== "AbortError") {
        setError(err.message);
        setStatus("error");
      }
    });
    return () => controller.abort();
  }, []);

  // POST (nieuw) of PUT (wijzigen)
  async function saveProject(gegevens) {
    setMessage("");
    const url = editing ? `/api/projects/${editing.id}` : "/api/projects";
    const token = await haalCsrfToken();
    const response = await fetch(url, {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": token },
      body: JSON.stringify(gegevens),
    });

    if (response.status === 401)
      throw new Error("Je bent niet ingelogd. Log eerst in.");
    if (response.status === 403)
      throw new Error(
        "Je bent ingelogd, maar alleen een Editor of Admin mag dit.",
      );
    if (!response.ok) {
      const details = await response.json().catch(() => ({}));
      const fout = new Error("Controleer de invoer.");
      fout.errors = details.errors; // veldfouten van de API (400)
      throw fout;
    }

    setEditing(undefined); // formulier dicht
    await loadProjects(); // lijst verversen
    setMessage("Project opgeslagen.");
  }

  // DELETE /api/projects/5: eerst bevestigen
  async function removeProject(project) {
    if (!window.confirm(`Project "${project.titel}" verwijderen?`)) return;
    setMessage("");
    setActionError("");

       const token = await haalCsrfToken();
    const response = await fetch(`/api/projects/${project.id}`, {
      method: "DELETE",
      headers: { "X-CSRF-TOKEN": token },
    });

    if (response.status === 401)
      setActionError("Je bent niet ingelogd. Log eerst in.");
    else if (response.status === 403)
      setActionError(
        "Je bent ingelogd, maar alleen een Editor of Admin mag dit.",
      );
    else if (!response.ok)
      setActionError(`Verwijderen mislukt (${response.status}).`);
    else {
      await loadProjects();
      setMessage("Project verwijderd.");
    }
  }

  return (
    <section aria-label="Projecten">
      <h2>Projecten</h2>
      {user && !canEdit && (
        <p>
          Je bent ingelogd als Gast: je kunt alles bekijken. Alleen een Editor
          of Admin kan projecten beheren.
        </p>
      )}

      {message && <p role="status">{message}</p>}
      {actionError && <p role="alert">{actionError}</p>}
      {canEdit && editing === undefined && (
        <button onClick={() => setEditing(null)}>Nieuw project</button>
      )}

      {canEdit && editing !== undefined && (
        <ProjectForm
          key={editing?.id ?? "nieuw"}
          project={editing}
          onSave={saveProject}
          onCancel={() => setEditing(undefined)}
        />
      )}

      {status === "loading" && <p role="status">Projecten laden…</p>}
      {status === "error" && <p role="alert">Ophalen mislukt: {error}</p>}
      {status === "empty" && <p>Er zijn nog geen projecten.</p>}

      {status === "success" &&
        projects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            canEdit={canEdit}
            onEdit={() => setEditing(project)}
            onDelete={() => removeProject(project)}
          />
        ))}
    </section>
  );
}
