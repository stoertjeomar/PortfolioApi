import { useEffect, useState } from "react";
import BlogpostCard from "../components/BlogpostCard.jsx";
import { getBlogposts } from "../api/blogposts.js";

export default function BlogpostsPage() {
  const [blogposts, setBlogposts] = useState([]);
  const [status, setStatus] = useState("loading"); // loading, empty, success of error
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadBlogposts() {
      try {
        const data = await getBlogposts(controller.signal);
        setBlogposts(data);
        setStatus(data.length ? "success" : "empty");
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
          setStatus("error");
        }
      }
    }

    loadBlogposts();
    return () => controller.abort();
  }, []);

  if (status === "loading") return <p role="status">Blogposts laden…</p>;
  if (status === "error") return <p role="alert">Ophalen mislukt: {error}</p>;
  if (status === "empty") return <p>Geen blogposts gevonden.</p>;

  return (
    <section aria-label="Blogposts">
      <h2>Blogposts</h2>
      {blogposts.map((blogpost) => (
        <BlogpostCard key={blogpost.id} blogpost={blogpost} />
      ))}
    </section>
  );
}
