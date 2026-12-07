import { Link } from "react-router";

export default function BlogpostCard({ blogpost }) {
  return (
    <article className="kaart">
      <h3>{blogpost.titel}</h3>
      <p>{new Date(blogpost.publicatiedatum).toLocaleDateString("nl-NL")}</p>
      <p>{blogpost.inhoud.slice(0, 100)}…</p>
      <Link to={`/blogposts/${blogpost.id}`}>Lees blogpost</Link>
    </article>
  );
}
