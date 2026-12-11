import { useEffect, useState } from "react";
import BlogpostCard from "../components/BlogpostCard.jsx";
import BlogpostForm from "../components/BlogpostForm.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { haalCsrfToken } from "../auth/csrf.js";

export default function BlogpostsPage() {
  const [blogposts, setBlogposts] = useState([]);
  const [status, setStatus] = useState("loading"); // loading, empty, success of error
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [editing, setEditing] = useState(undefined); // undefined = dicht, null = nieuw, blogpost = wijzigen
  const { canEdit, user } = useAuth();

  // GET /api/blogposts: alle blogposts ophalen
  async function loadBlogposts(signal) {
    const response = await fetch("/api/blogposts", { signal });
    if (!response.ok) throw new Error(`Ophalen mislukt (${response.status})`);
    const data = await response.json();
    setBlogposts(data);
    setStatus(data.length ? "success" : "empty");
  }

  useEffect(() => {
    const controller = new AbortController();
    loadBlogposts(controller.signal).catch((err) => {
      if (err.name !== "AbortError") {
        setError(err.message);
        setStatus("error");
      }
    });
    return () => controller.abort();
  }, []);

  // POST (nieuw) of PUT (wijzigen)
  async function saveBlogpost(gegevens) {
    setMessage("");
    const url = editing ? `/api/blogposts/${editing.id}` : "/api/blogposts";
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
      fout.errors = details.errors;
      throw fout;
    }

    setEditing(undefined);
    await loadBlogposts();
    setMessage("Blogpost opgeslagen.");
  }

  // DELETE /api/blogposts/5: eerst bevestigen
  async function removeBlogpost(blogpost) {
    if (!window.confirm(`Blogpost "${blogpost.titel}" verwijderen?`)) return;
    setMessage("");
    setActionError("");

    const token = await haalCsrfToken();
    const response = await fetch(`/api/blogposts/${blogpost.id}`, {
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
      await loadBlogposts();
      setMessage("Blogpost verwijderd.");
    }
  }

  return (
    <section aria-label="Blogposts">
      <h2>Blogposts</h2>
      {user && !canEdit && (
        <p>
          Je bent ingelogd als Gast: je kunt alles bekijken. Alleen een Editor
          of Admin kan blogposts beheren.
        </p>
      )}

      {message && <p role="status">{message}</p>}
      {actionError && <p role="alert">{actionError}</p>}

      {canEdit && editing === undefined && (
        <button onClick={() => setEditing(null)}>Nieuwe blogpost</button>
      )}

      {canEdit && editing !== undefined && (
        <BlogpostForm
          key={editing?.id ?? "nieuw"}
          blogpost={editing}
          onSave={saveBlogpost}
          onCancel={() => setEditing(undefined)}
        />
      )}

      {status === "loading" && <p role="status">Blogposts laden…</p>}
      {status === "error" && <p role="alert">Ophalen mislukt: {error}</p>}
      {status === "empty" && <p>Er zijn nog geen blogposts.</p>}

      {status === "success" &&
        blogposts.map((blogpost) => (
          <BlogpostCard
            key={blogpost.id}
            blogpost={blogpost}
            canEdit={canEdit}
            onEdit={() => setEditing(blogpost)}
            onDelete={() => removeBlogpost(blogpost)}
          />
        ))}
    </section>
  );
}
