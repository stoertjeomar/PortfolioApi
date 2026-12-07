import { Link } from "react-router";

export default function ProjectCard({ project, canEdit, onEdit, onDelete }) {
  return (
    <article className="kaart">
      <h3>{project.titel}</h3>
      <p>{project.categorie}</p>
      <p>{project.beschrijving}</p>
      <Link to={`/projects/${project.id}`}>Bekijk project</Link>
      {canEdit && (
        <p>
          <button onClick={onEdit}>Wijzigen</button>
          <button onClick={onDelete}>Verwijderen</button>
        </p>
      )}
    </article>
  );
}
