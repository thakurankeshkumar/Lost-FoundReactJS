import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { apiRequest } from "./api";
import { useAuth } from "./useAuth";

const memberLinks = [
  ["Dashboard", "/dashboard"],
  ["Browse reports", "/reports"],
  ["My reports", "/my-reports"],
  ["Profile", "/profile"],
];
const adminLinks = [
  ["Overview", "/admin"],
  ["Reports", "/admin/reports"],
  ["Users", "/admin/users"],
  ["Claims", "/admin/claims"],
  ["Profile", "/profile"],
];

export function SiteNavbar({ landing = false }) {
  const { user, setUser, status, authError, refreshUser } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const links = user
    ? user.role === "admin" ? adminLinks : memberLinks
    : landing
      ? [["How it works", "/#how-it-works"], ["Categories", "/#categories"], ["Browse reports", "/reports"]]
      : [["Browse reports", "/reports"]];

  async function logout() {
    setMessage("");
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
      setUser(null);
      navigate("/login", { replace: true });
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <header className="site-header">
      <div className="nav-wrap">
        <Link className="brand" to={user?.role === "admin" ? "/admin" : user ? "/dashboard" : "/"}>
          <img src="/Logo.png" alt="" />
          <span><strong>FindBack</strong><small>LOST &amp; FOUND PLATFORM</small></span>
        </Link>
        <nav className={`main-nav ${menuOpen ? "nav-open" : ""}`} aria-label="Main navigation">
          {links.map(([label, path]) => (
            <NavLink key={path} to={path} onClick={() => setMenuOpen(false)}>{label}</NavLink>
          ))}
          <div className="nav-account">
            {status === "loading" && <span className="muted small">Checking account...</span>}
            {status === "error" && <button className="text-button" onClick={refreshUser}>{authError ? "Retry account check" : "Account check failed"}</button>}
            {user ? (
              <>
                {user.role !== "admin" && <Link className="button button-primary button-small" to="/reports/new" onClick={() => setMenuOpen(false)}>Create report</Link>}
                <span className="nav-user">{user.name}</span>
                <button className="button button-outline button-small" onClick={logout}>Log out</button>
              </>
            ) : status === "ready" ? (
              <>
                <Link className="button button-outline button-small" to="/login">Log in</Link>
                <Link className="button button-primary button-small" to="/register">Create account</Link>
              </>
            ) : null}
          </div>
        </nav>
        <button className="menu-toggle" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>
          {menuOpen ? "×" : "☰"}
        </button>
      </div>
      {message && <p className="notice notice-error nav-notice" role="alert">{message}</p>}
    </header>
  );
}

export function PageHeading({ eyebrow, title, description, level = 1 }) {
  const Heading = level === 2 ? "h2" : "h1";
  return <div className="page-heading">
    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
    <Heading>{title}</Heading>
    {description && <p className="muted">{description}</p>}
  </div>;
}

export function Notice({ children, tone = "error" }) {
  if (!children) return null;
  return <p className={`notice notice-${tone}`} role={tone === "error" ? "alert" : "status"}>{children}</p>;
}

export function StatusBadge({ children }) {
  const value = String(children || "unknown");
  return <span className={`badge badge-${value.replaceAll("_", "-")}`}>{value.replaceAll("_", " ")}</span>;
}

export function EmptyState({ title, children }) {
  return <div className="empty-state"><h3>{title}</h3>{children}</div>;
}

export function ReportCard({ report }) {
  return <article className="report-card">
    <Link className="report-image" to={`/reports/${report._id}`} aria-label={`View ${report.title}`}>
      {report.images?.[0]?.url
        ? <img src={report.images[0].url} alt={report.title} />
        : <span aria-hidden="true">📦</span>}
    </Link>
    <div className="report-card-body">
      <div className="card-meta"><StatusBadge>{report.type}</StatusBadge><span className="muted small">{report.category}</span></div>
      <h3><Link to={`/reports/${report._id}`}>{report.title}</Link></h3>
      <p className="muted clamp">{report.description}</p>
      <p className="muted small">{[report.city, report.state].filter(Boolean).join(", ")}</p>
      <Link className="button button-outline button-block" to={`/reports/${report._id}`}>View details</Link>
    </div>
  </article>;
}

export function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  return <div className="pagination">
    <button className="button button-outline" disabled={pagination.page <= 1} onClick={() => onPage(pagination.page - 1)}>Previous</button>
    <span>Page {pagination.page} of {pagination.totalPages}</span>
    <button className="button button-outline" disabled={pagination.page >= pagination.totalPages} onClick={() => onPage(pagination.page + 1)}>Next</button>
  </div>;
}

export function Footer() {
  return <footer className="site-footer"><strong>FindBack</strong><span>Helping belongings find their way home.</span><span>© 2026 FindBack</span></footer>;
}
