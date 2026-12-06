export default function ProjectCard({ project }) {
  return (
    <article className="kaart">
      <h3>{project.titel}</h3>
      <p>{project.categorie}</p>
      <p>{project.beschrijving}</p>
    </article>
  );
}