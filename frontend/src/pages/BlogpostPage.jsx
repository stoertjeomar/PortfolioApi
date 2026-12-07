import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

export default function BlogpostPage() {
  const { blogpostId } = useParams(); // id uit de URL lezen
  const [blogpost, setBlogpost] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");

    async function load() {
      try {
        const response = await fetch(`/api/blogposts/${blogpostId}`, {
          signal: controller.signal,
        });
        if (response.status === 404) {
          setStatus("notfound");
          return;
        }
        if (!response.ok) throw new Error(`Fout ${response.status}`);
        const data = await response.json();
        setBlogpost(data);
        setStatus("success");
      } catch (err) {
        if (err.name !== "AbortError") setStatus("error");
      }
    }

    load();
    return () => controller.abort(); // ander id? oud verzoek afbreken
  }, [blogpostId]);

  if (status === "loading") return <p role="status">Blogpost laden…</p>;
  if (status === "error") return <p role="alert">Ophalen mislukt.</p>;
  if (status === "notfound") return <p>Deze blogpost bestaat niet.</p>;

  return (
    <article>
      <h2>{blogpost.titel}</h2>
      <p>
        Datum: {new Date(blogpost.publicatiedatum).toLocaleDateString("nl-NL")}
      </p>
      <p>{blogpost.inhoud}</p>
      <Link to="/blogposts">← Terug naar blogposts</Link>
    </article>
  );
}
