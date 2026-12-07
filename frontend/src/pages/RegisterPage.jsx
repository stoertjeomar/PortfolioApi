import { useState } from "react";
import { Link, useNavigate } from "react-router";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setErrors([]);
    try {
      // POST /api/auth/register: nieuw account (krijgt geen rol = Gast)
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        // Identity stuurt per regel een fout, bijv. "wachtwoord te kort"
        const details = await response.json().catch(() => ({}));
        const lijst = Object.values(details.errors ?? {}).flat();
        setErrors(
          lijst.length ? lijst : [`Registreren mislukt (${response.status}).`],
        );
        return;
      }
      navigate("/login"); // gelukt: nu inloggen
    } catch {
      setErrors(["Registreren mislukt."]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>Registreren</h2>
      <p>Een nieuw account is een Gast: je kunt alles bekijken.</p>
      <form onSubmit={submit}>
        <label htmlFor="register-email">E-mailadres</label>
        <input
          id="register-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label htmlFor="register-password">Wachtwoord</label>
        <input
          id="register-password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {errors.length > 0 && (
          <ul role="alert">
            {errors.map((fout) => (
              <li key={fout}>{fout}</li>
            ))}
          </ul>
        )}
        <button disabled={busy}>{busy ? "Bezig…" : "Registreren"}</button>
      </form>
      <p>
        Al een account? <Link to="/login">Inloggen</Link>
      </p>
    </section>
  );
}
