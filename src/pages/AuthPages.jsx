import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "../api";
import { Notice, SiteNavbar } from "../components";
import { useAuth } from "../useAuth";
import { firstValidationMessage, loginSchema, registerSchema } from "../validation";

export function LoginPage() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { refreshUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function submit(event) {
    event.preventDefault();
    setError("");
    const validation = loginSchema.safeParse(form);
    if (!validation.success) return setError(firstValidationMessage(validation));

    setLoading(true);
    try {
      const data = await apiRequest("/api/auth/login", { method: "POST", body: validation.data });
      const currentUser = await refreshUser();
      if (!currentUser) throw new Error("Login succeeded, but the session cookie was not received. Check the backend CORS and cookie settings.");
      navigate(data.user?.role === "admin" ? "/admin" : location.state?.from?.pathname || "/dashboard", { replace: true });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  }

  return <div className="site-shell"><SiteNavbar /><main className="auth-main"><section className="auth-card">
    <p className="eyebrow">WELCOME BACK</p><h1>Log in to FindBack</h1><p className="muted">Manage your reports and find your belongings.</p>
    <form className="form-stack" onSubmit={submit} noValidate>
      <label>Email address<input type="email" autoComplete="email" maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
      <label>Password<input type="password" autoComplete="current-password" maxLength={72} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required /></label>
      <Notice>{error}</Notice>
      <button className="button button-primary button-block" disabled={loading}>{loading ? "Logging in..." : "Log in"}</button>
    </form>
    <p className="auth-switch">Don’t have an account? <Link to="/register">Create account</Link></p>
  </section></main></div>;
}

export function RegisterPage() {
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { refreshUser } = useAuth();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setError("");
    const validation = registerSchema.safeParse(form);
    if (!validation.success) return setError(firstValidationMessage(validation));

    setLoading(true);
    try {
      const account = Object.fromEntries(
        Object.entries(validation.data).filter(([key]) => key !== "confirmPassword")
      );
      const data = await apiRequest("/api/auth/register", { method: "POST", body: account });
      const currentUser = await refreshUser();
      if (!currentUser) throw new Error("Account created, but the session cookie was not received. Check the backend CORS and cookie settings.");
      navigate(data.user?.role === "admin" ? "/admin" : "/dashboard", { replace: true });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  }

  return <div className="site-shell"><SiteNavbar /><main className="auth-main"><section className="auth-card">
    <p className="eyebrow">JOIN FINDBACK</p><h1>Create an account</h1><p className="muted">Help lost belongings find their way home.</p>
    <form className="form-stack" onSubmit={submit} noValidate>
      <label>Full name<input autoComplete="name" minLength={2} maxLength={60} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
      <label>Email address<input type="email" autoComplete="email" maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
      <label>Password<input type="password" autoComplete="new-password" minLength={8} maxLength={72} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required /></label>
      <label>Confirm password<input type="password" autoComplete="new-password" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} required /></label>
      <Notice>{error}</Notice>
      <button className="button button-primary button-block" disabled={loading}>{loading ? "Creating account..." : "Create account"}</button>
    </form>
    <p className="auth-switch">Already registered? <Link to="/login">Log in</Link></p>
  </section></main></div>;
}
