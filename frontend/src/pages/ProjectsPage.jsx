import { useEffect, useState } from "react";
import ProjectCard from "../components/ProjectCard.jsx";
import ProjectForm from "../components/ProjectForm.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
} from "../api/projects.js";

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [status, setStatus] = useState("loading"); // loading, empty, success of error
  const [error, setError] = useState("");
  const [message, setMessage] = useState(""); // uitkomst van een actie
  const [editing, setEditing] = useState(undefined); // undefined = dicht, null = nieuw, project = wijzigen
  const [actionError, setActionError] = useState(""); // fout bij opslaan of verwijderen
  const { canEdit } = useAuth();

  // Lijst ophalen (ook na opslaan of verwijderen)
  async function loadProjects(signal) {
    const data = await getProjects(signal);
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

  // Nieuw (POST) of wijzigen (PUT)
  async function saveProject(gegevens) {
    setMessage("");
    if (editing) await updateProject(editing.id, gegevens);
    else await createProject(gegevens);
    setEditing(undefined); // formulier dicht
    await loadProjects(); // lijst verversen
    setMessage("Project opgeslagen.");
  }

  // Verwijderen (DELETE), maar eerst bevestigen
  async function removeProject(project) {
    if (!window.confirm(`Project "${project.titel}" verwijderen?`)) return; // Annuleren = stoppen
    setMessage("");
    setActionError("");
    try {
      await deleteProject(project.id);
      await loadProjects(); // lijst verversen
      setMessage("Project verwijderd.");
    } catch (err) {
      setActionError(`Verwijderen mislukt: ${err.message}`);
    }
  }

  return (
    <section aria-label="Projecten">
      <h2>Projecten</h2>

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
