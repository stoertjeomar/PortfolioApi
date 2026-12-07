import { apiRequest } from "./client.js";

export const register = (gegevens) =>
  apiRequest("/auth/register", { method: "POST", body: gegevens });

export const login = (gegevens) =>
  apiRequest("/auth/login?useCookies=true", { method: "POST", body: gegevens });

export const getMe = () => apiRequest("/auth/me");

export const logout = () => apiRequest("/auth/logout", { method: "POST" });
