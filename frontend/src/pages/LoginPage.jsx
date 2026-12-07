import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../auth/AuthContext.jsx";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault(); // geen herladen van de pagina
    setBusy(true);
    setError("");
    try {
      await login({ email, password });
      navigate("/projects"); // gelukt: naar de projecten
    } catch (err) {
      setError(
        err.status === 401
          ? "E-mailadres of wachtwoord klopt niet."
          : err.message,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>Inloggen</h2>
      <form onSubmit={submit}>
        <label htmlFor="login-email">E-mailadres</label>
        <input
          id="login-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label htmlFor="login-password">Wachtwoord</label>
        <input
          id="login-password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p role="alert">{error}</p>}
        <button disabled={busy}>{busy ? "Bezig…" : "Inloggen"}</button>
      </form>
      <p>
        Nog geen account? <Link to="/register">Registreren</Link>
      </p>
    </section>
  );
}
