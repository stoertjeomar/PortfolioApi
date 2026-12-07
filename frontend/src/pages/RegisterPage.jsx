import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { register } from "../api/auth.js";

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
      await register({ email, password });
      navigate("/login"); // gelukt: nu inloggen
    } catch (err) {
      // De API stuurt per regel een fout, bijv. "wachtwoord te kort"
      const lijst = Object.values(err.errors ?? {}).flat();
      setErrors(lijst.length ? lijst : [err.message]);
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
