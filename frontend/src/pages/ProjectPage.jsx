import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { getProject } from "../api/projects.js";

export default function ProjectPage() {
  const { projectId } = useParams();               // id uit de URL lezen
  const [project, setProject] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");

    async function load() {
      try {
        const data = await getProject(projectId, controller.signal);
        setProject(data);
        setStatus("success");
      } catch (err) {
        if (err.name !== "AbortError") {
          // 404 = dit id bestaat niet
          setStatus(err.status === 404 ? "notfound" : "error");
        }
      }
    }

    load();
    return () => controller.abort();         // ander id? oud verzoek afbreken
  }, [projectId]);

  if (status === "loading") return <p role="status">Project laden…</p>;
  if (status === "error") return <p role="alert">Ophalen mislukt.</p>;
  if (status === "notfound") return <p>Dit project bestaat niet.</p>;

  return (
    <article>
      <h2>{project.titel}</h2>
      <p>Categorie: {project.categorie}</p>
      <p>{project.beschrijving}</p>
      <p>Datum: {new Date(project.datum).toLocaleDateString("nl-NL")}</p>
      <p><a href={project.gitHubUrl}>Bekijk op GitHub</a></p>
      <Link to="/projects">← Terug naar projecten</Link>
    </article>
  );
}