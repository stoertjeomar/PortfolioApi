import { createContext, useContext, useEffect, useState } from "react";
import { haalCsrfToken } from "./csrf.js";

const AuthContext = createContext(null);

// Elke pagina kan met useAuth() de gebruiker opvragen
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null = niet ingelogd
  const [authStatus, setAuthStatus] = useState("loading");

  // GET /api/auth/me: wie is er ingelogd? (via de cookie)
  async function refreshUser() {
    try {
      const response = await fetch("/api/auth/me");
      if (response.ok) setUser(await response.json());
      else setUser(null); // 401 = niet ingelogd
    } catch {
      setUser(null);
    } finally {
      setAuthStatus("ready");
    }
  }

  // Eén keer bij het openen of verversen van de site
  useEffect(() => {
    refreshUser();
  }, []);

  // POST /api/auth/login?useCookies=true: inloggen, de API zet een cookie
  async function login(gegevens) {
    const response = await fetch("/api/auth/login?useCookies=true", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(gegevens),
    });
    if (response.status === 401)
      throw new Error("E-mailadres of wachtwoord klopt niet.");
    if (!response.ok) throw new Error(`Inloggen mislukt (${response.status}).`);
    await refreshUser(); // daarna de rollen ophalen
  }

  // POST /api/auth/logout: uitloggen, de API verwijdert de cookie
    async function logout() {
    const token = await haalCsrfToken();
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "X-CSRF-TOKEN": token },
    });
    setUser(null);
  }

  // Mag deze gebruiker beheren? Alleen Editor of Admin
  const canEdit =
    user != null &&
    (user.rollen.includes("Editor") || user.rollen.includes("Admin"));

  return (
    <AuthContext.Provider
      value={{ user, authStatus, canEdit, login, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}
