import { useEffect, useState } from "react";
import ProjectCard from "../components/ProjectCard.jsx";
import { getProjects } from "../api/projects.js";

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);        // de lijst
  const [status, setStatus] = useState("loading");          // loading, empty, success of error
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const data = await getProjects(controller.signal);
        setProjects(data);
        setStatus(data.length ? "success" : "empty");
      } catch (err) {
        // Afgebroken verzoek is geen echte fout
        if (err.name !== "AbortError") {
          setError(err.message);
          setStatus("error");
        }
      }
    }

    load();
    return () => controller.abort();    // pagina weg? verzoek afbreken
  }, []);

  if (status === "loading") return <p role="status">Projecten laden…</p>;
  if (status === "error") return <p role="alert">Ophalen mislukt: {error}</p>;
  if (status === "empty") return <p>Er zijn nog geen projecten.</p>;

  return (
    <section aria-label="Projecten">
      <h2>Projecten</h2>
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </section>
  );
}