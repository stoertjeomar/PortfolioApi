import { Link, Route, Routes } from "react-router";
import ProjectsPage from "./pages/ProjectsPage.jsx";
import ProjectPage from "./pages/ProjectPage.jsx";
import BlogpostsPage from "./pages/BlogpostsPage.jsx";
import BlogpostPage from "./pages/BlogpostPage.jsx";

export default function App() {
  return (
    <>
      <header>
        <h1>Omar Moussaten</h1>
        <nav aria-label="Hoofdnavigatie">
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
          <Route path="*" element={<p>Pagina niet gevonden.</p>} />
        </Routes>
      </main>
      <footer>omar moussaten</footer>
    </>
  );
}
