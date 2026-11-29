
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { initialAlerts, initialReports } from "./data.js";

const Ctx = createContext(null);

export const useApp = () => useContext(Ctx);

// =====================================
// BACKEND API URL
// =====================================

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "https://alandi-flood-backend.onrender.com"
).replace(/\/+$/, "");

const AUTH_URL = `${API_URL}/api/auth`;

// =====================================
// SAFE RESPONSE HANDLER
// =====================================

async function readResponse(response) {
  const text = await response.text();

  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return {
      message: text || "Server returned an invalid response",
    };
  }
}

// =====================================
// APP PROVIDER
// =====================================

export function AppProvider({ children }) {
  // =====================================
  // THEME
  // =====================================

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("theme") || "light";
    } catch {
      return "light";
    }
  });

  // =====================================
  // DASHBOARD DATA
  // =====================================

  const [alerts, setAlerts] = useState(initialAlerts);
  const [reports, setReports] = useState(initialReports);
  const [toasts, setToasts] = useState([]);

  // =====================================
  // AUTHENTICATION
  // =====================================

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // =====================================
  // THEME EFFECT
  // =====================================

  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    try {
      localStorage.setItem("theme", theme);
    } catch {
      // Ignore localStorage errors
    }
  }, [theme]);

  // =====================================
  // TOAST NOTIFICATION
  // =====================================

  const toast = useCallback((message, type = "success") => {
    const id = Date.now() + Math.random();

    setToasts((previous) => [
      ...previous,
      {
        id,
        message,
        type,
      },
    ]);

    setTimeout(() => {
      setToasts((previous) =>
        previous.filter((item) => item.id !== id)
      );
    }, 3500);
  }, []);

  // =====================================
  // CHECK EXISTING LOGIN SESSION
  // =====================================

  const checkAuth = useCallback(async () => {
    try {
      const response = await fetch(`${AUTH_URL}/me`, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      });

      const data = await readResponse(response);

      if (!response.ok) {
        setUser(null);
        return null;
      }

      setUser(data.user || null);

      return data.user || null;
    } catch (error) {
      console.error("Authentication Error:", error);

      setUser(null);

      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  // =====================================
  // CHECK SESSION WHEN APP STARTS
  // =====================================

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // =====================================
  // LOGIN
  // =====================================

  const login = async (email, password) => {
    const response = await fetch(`${AUTH_URL}/login`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email,
        password,
      }),
    });

    const data = await readResponse(response);

    if (!response.ok) {
      throw new Error(data.message || "Login failed");
    }

    setUser(data.user || null);

    return data;
  };

  // =====================================
  // SIGNUP
  // =====================================

  const signup = async (name, email, password) => {
    const response = await fetch(`${AUTH_URL}/signup`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        name,
        email,
        password,
      }),
    });

    const data = await readResponse(response);

    if (!response.ok) {
      throw new Error(data.message || "Signup failed");
    }

    return data;
  };

  // =====================================
  // LOGOUT
  // =====================================

  const logout = async () => {
    const response = await fetch(`${AUTH_URL}/logout`, {
      method: "POST",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    });

    const data = await readResponse(response);

    if (!response.ok) {
      throw new Error(data.message || "Logout failed");
    }

    setUser(null);

    return data;
  };

  // =====================================
  // CONTEXT VALUES
  // =====================================

  const value = {
    theme,

    toggleTheme: () =>
      setTheme((currentTheme) =>
        currentTheme === "light" ? "dark" : "light"
      ),

    alerts,
    setAlerts,

    reports,
    setReports,

    toast,

    user,
    setUser,

    authLoading,
    checkAuth,

    login,
    signup,
    logout,
  };

  // =====================================
  // PROVIDER
  // =====================================

  return (
    <Ctx.Provider value={value}>
      {children}

      <div className="toasts" aria-live="polite">
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`toast ${item.type}`}
          >
            {item.message}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
