import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { apiRequest } from "./api";
import AuthContext from "./authContext";
import { useAuth } from "./useAuth";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");
  const [authError, setAuthError] = useState("");

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest("/api/auth/me");
      setUser(data.user);
      setStatus("ready");
      setAuthError("");
      return data.user;
    } catch (error) {
      setUser(null);
      setStatus(error.status === 401 ? "ready" : "error");
      setAuthError(error.status === 401 ? "" : error.message);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest("/api/auth/me")
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        setStatus("ready");
        setAuthError("");
      })
      .catch((error) => {
        if (!active) return;
        setUser(null);
        setStatus(error.status === 401 ? "ready" : "error");
        setAuthError(error.status === 401 ? "" : error.message);
      });
    return () => { active = false; };
  }, []);

  return (
    <AuthContext.Provider value={{ user, status, authError, setUser, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function RequireAuth({ children, adminOnly = false, memberOnly = false }) {
  const { user, status, authError } = useAuth();
  const location = useLocation();

  if (status === "loading") return <LoadingPage message="Checking your account..." />;
  if (status === "error") return <ErrorPage message={authError || "Unable to check your account. Check the API connection and try again."} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (adminOnly && user.role !== "admin") return <Navigate to="/dashboard" replace />;
  if (memberOnly && user.role === "admin") return <Navigate to="/admin" replace />;
  return children;
}

export function LoadingPage({ message = "Loading..." }) {
  return <main className="screen-state" aria-live="polite">{message}</main>;
}

export function ErrorPage({ message }) {
  return <main className="screen-state error-state" role="alert">
    <h1>Unable to load this page</h1>
    <p>{message}</p>
    <Link className="button button-outline" to="/">Back to home</Link>
  </main>;
}
