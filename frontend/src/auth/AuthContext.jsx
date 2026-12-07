import { createContext, useContext, useEffect, useState } from "react";
import * as authApi from "../api/auth.js";

const AuthContext = createContext(null);

// Elke pagina kan met useAuth() de gebruiker opvragen
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null = niet ingelogd
  const [authStatus, setAuthStatus] = useState("loading");

  // Vraag de API wie er is ingelogd (via de cookie)
  async function refreshUser() {
    try {
      const huidige = await authApi.getMe();
      setUser(huidige);
    } catch {
      setUser(null); // 401 = niet ingelogd
    } finally {
      setAuthStatus("ready");
    }
  }

  // Eén keer bij het openen of verversen van de site
  useEffect(() => {
    refreshUser();
  }, []);

  async function login(gegevens) {
    await authApi.login(gegevens);
    await refreshUser(); // daarna de rollen ophalen
  }

  async function logout() {
    await authApi.logout();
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
