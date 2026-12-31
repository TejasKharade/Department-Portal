import { createContext, useContext, useEffect, useState } from "react";
import { apiRequest } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [connectionError, setConnectionError] = useState(false);
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        const result = await apiRequest("/auth/me");

        if (isMounted) {
          setUser(result.user);
        }
      } catch (error) {
        if (isMounted) {
          setUser(null);
          setConnectionError(error.code === "NETWORK_ERROR" || error.status >= 500);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, [restoreAttempt]);

  function retryConnection() {
    setConnectionError(false);
    setIsLoading(true);
    setRestoreAttempt((attempt) => attempt + 1);
  }

  async function login(role, loginId, password) {
    const isStudent = role === "student";
    const endpoint = isStudent
      ? "/auth/student/login"
      : "/auth/faculty/login";

    const idField = isStudent ? "prn" : "facultyId";

    const result = await apiRequest(endpoint, {
      method: "POST",
      body: {
        [idField]: loginId,
        password,
      },
    });

    setUser(result.user);
    return result.user;
  }

  async function logout() {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {connectionError ? (
        <main className="connection-error" role="alert">
          <h1>Portal temporarily unavailable</h1>
          <p>The server could not be reached. Your sign-in may still be active.</p>
          <button type="button" onClick={retryConnection}>Retry connection</button>
        </main>
      ) : children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
