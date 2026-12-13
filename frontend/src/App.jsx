import { Link, Route, Routes } from "react-router";
import { useAuth } from "./auth/AuthContext.jsx";
import ProjectsPage from "./pages/ProjectsPage.jsx";
import ProjectPage from "./pages/ProjectPage.jsx";
import BlogpostsPage from "./pages/BlogpostsPage.jsx";
import BlogpostPage from "./pages/BlogpostPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";

export default function App() {
  const { user, authStatus, logout } = useAuth();
  return (
    <>
      <header>
        <h1>Omar Moussaten</h1>
        <nav aria-label="Hoofdnavigatie">
          {authStatus === "ready" &&
            (user ? (
              <p>
                Ingelogd als {user.email} (
                {user.rollen.length ? user.rollen.join(", ") : "Gast"})
                <button onClick={logout}>Uitloggen</button>
              </p>
            ) : (
              <p>
                <Link to="/login">Inloggen</Link>
                <Link to="/register">Registreren</Link>
              </p>
            ))}
          <Link to="/blogposts">Blogposts</Link>
          <Link to="/projects">Projecten</Link>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/blogposts" element={<BlogpostsPage />} />
          <Route path="/blogposts/:blogpostId" element={<BlogpostPage />} />
          <Route path="/" element={<ProjectsPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:projectId" element={<ProjectPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="*" element={<p>Pagina niet gevonden.</p>} />
        </Routes>
      </main>
      <footer>© 2026 Omar Moussaten – portfolio versie 2</footer>    </>
  );
}
