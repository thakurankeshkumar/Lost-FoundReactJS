import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../useAuth";
import { EmptyState, Notice, PageHeading, Pagination, SiteNavbar, StatusBadge } from "../components";

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState({ reports: [], statistics: { total: 0, lost: 0, found: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try { setData(await apiRequest("/api/reports/mine")); setError(""); }
    catch (loadError) { setError(loadError.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  return <div className="site-shell"><SiteNavbar /><main className="page-container">
    <PageHeading eyebrow="YOUR DASHBOARD" title={`Welcome, ${user?.name?.split(" ")[0] || "User"}`} description="A quick overview of the reports you have shared." />
    <Notice>{error}</Notice><div className="stats-grid">{[["Total", data.statistics?.total || 0], ["Lost", data.statistics?.lost || 0], ["Found", data.statistics?.found || 0]].map(([label, value]) => <div className="stat-card" key={label}><span>{label}</span><strong>{Number(value).toLocaleString("en-IN")}</strong></div>)}</div>
    <section className="section-block"><div className="section-heading"><div><h2>Recent reports</h2><p className="muted small">Your latest submissions and their current status.</p></div><Link to="/my-reports">View all →</Link></div>
      {loading ? <div className="loading-panel">Loading reports...</div> : data.reports?.length ? <div className="stack-list">{data.reports.map((report) => <article className="panel list-row" key={report._id}><div><h3>{report.title}</h3><p className="muted small">{report.category} · {report.city}, {report.state}</p></div><div className="button-row"><StatusBadge>{report.type}</StatusBadge><StatusBadge>{report.status}</StatusBadge><Link to={`/reports/${report._id}`}>Details</Link></div></article>)}</div> : <EmptyState title="No reports yet"><p className="muted">Create a report to get started.</p><Link className="button button-primary" to="/reports/new">Create your first report</Link></EmptyState>}
    </section>
  </main></div>;
}

export function MyReportsPage() {
  const [reports, setReports] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    try { const data = await apiRequest("/api/reports/mine?all=true"); setReports(data.reports || []); setError(""); }
    catch (loadError) { setError(loadError.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  async function removeReport(id) {
    if (!window.confirm("Are you sure you want to remove this report?")) return;
    setBusy(id); setError(""); setMessage("");
    try { await apiRequest(`/api/reports/${id}`, { method: "DELETE" }); setReports((items) => items.map((item) => item._id === id ? { ...item, status: "removed" } : item)); setMessage("Report removed successfully."); }
    catch (removeError) { setError(removeError.message); }
    finally { setBusy(""); }
  }
  const visible = reports.filter((report) => filter === "all" || report.type === filter);
  return <div className="site-shell"><SiteNavbar /><main className="page-container">
    <PageHeading eyebrow="YOUR ACTIVITY" title="My reports" description="View and manage the lost and found reports you have submitted." />
    <Notice>{error}</Notice><Notice tone="success">{message}</Notice>
    <section className="section-block"><div className="section-heading"><h2>Submitted reports ({reports.length})</h2><div className="button-row">{[["all", "All reports"], ["lost", "Lost"], ["found", "Found"]].map(([value, label]) => <button key={value} className={`button ${filter === value ? "button-primary" : "button-outline"}`} onClick={() => setFilter(value)}>{label}</button>)}</div></div>
      {loading ? <div className="loading-panel">Loading your reports...</div> : visible.length ? <div className="stack-list">{visible.map((report) => <article className="panel list-row" key={report._id}><div><h3>{report.title}</h3><p className="muted small">{report.category} · {report.city}, {report.state}</p><p className="muted small">Status: {report.status?.replaceAll("_", " ")}</p></div><div className="button-row"><Link className="button button-outline button-small" to={`/reports/${report._id}`}>View</Link>{report.status === "active" && <><Link className="button button-outline button-small" to={`/reports/${report._id}/edit`}>Edit</Link><button className="button button-danger button-small" disabled={busy === report._id} onClick={() => removeReport(report._id)}>{busy === report._id ? "Removing..." : "Remove"}</button></>}</div></article>)}</div> : <EmptyState title={reports.length ? "No reports in this category" : "You haven't submitted any reports"}><p className="muted">Your submitted reports will appear here.</p>{!reports.length && <Link className="button button-primary" to="/reports/new">Create your first report</Link>}</EmptyState>}
    </section>
  </main></div>;
}

export function ProfilePage() {
  const { user } = useAuth();
  return <div className="site-shell"><SiteNavbar /><main className="page-container narrow-container">
    <PageHeading eyebrow="ACCOUNT" title="Your profile" description="Your FindBack account details and account type." />
    <section className="panel profile-card"><div className="profile-header"><span>{user?.name?.charAt(0) || "U"}</span><div><h2>{user?.name}</h2><p className="muted">{user?.role} account</p></div></div><dl className="info-list"><div><dt>Full name</dt><dd>{user?.name}</dd></div><div><dt>Email address</dt><dd>{user?.email}</dd></div><div><dt>Account role</dt><dd><StatusBadge>{user?.role}</StatusBadge></dd></div><div><dt>Account ID</dt><dd className="break-all">{user?.id}</dd></div></dl></section>
    <section className="panel section-block"><h2>Go to your workspace</h2><p className="muted">Continue managing your FindBack activity.</p><div className="button-row">{user?.role === "admin" ? <Link className="button button-primary" to="/admin">Open admin workspace</Link> : <><Link className="button button-primary" to="/my-reports">Manage my reports</Link><Link className="button button-outline" to="/reports">Browse reports</Link></>}</div></section>
  </main></div>;
}

export function AdminOverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { setData(await apiRequest("/api/admin/overview")); setError(""); }
    catch (loadError) { setError(loadError.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  const stats = data?.statistics || {};
  return <div className="site-shell"><SiteNavbar /><main className="page-container">
    <PageHeading eyebrow="ADMIN WORKSPACE" title={`Welcome back, ${user?.name?.split(" ")[0] || "Admin"}`} description="Manage community reports, members, and ownership claims." />
    <Notice>{error}</Notice>{loading ? <div className="loading-panel">Loading admin dashboard...</div> : data && <>
      <div className="stats-grid stats-four">{[["Total reports", stats.totalReports], ["Active reports", stats.activeReports], ["Registered users", stats.totalUsers], ["Pending claims", stats.pendingClaims]].map(([title, value]) => <div className="stat-card" key={title}><span>{title}</span><strong>{Number(value || 0).toLocaleString("en-IN")}</strong></div>)}</div>
      <section className="section-block"><h2>Platform management</h2><div className="admin-links">{[["Reports", "/admin/reports", "Review and moderate community submissions."], ["Users", "/admin/users", "Find member accounts and manage access."], ["Claims", "/admin/claims", "Track ownership requests and handovers."]].map(([title, to, description]) => <Link className="panel admin-link" to={to} key={to}><h3>{title} →</h3><p className="muted">{description}</p></Link>)}</div></section>
      <section className="section-block admin-activity"><div className="panel"><div className="section-heading"><h2>Latest reports</h2><Link to="/admin/reports">View all</Link></div>{data.recentReports?.length ? data.recentReports.map((report) => <p className="activity-row" key={report._id}><Link to={`/reports/${report._id}`}>{report.title}</Link><span className="muted small">{report.type} · {report.city}, {report.state}</span></p>) : <p className="muted">No reports to show yet.</p>}</div>
      <div className="panel"><div className="section-heading"><h2>Latest claims</h2><Link to="/admin/claims">View all</Link></div>{data.recentClaims?.length ? data.recentClaims.map((claim) => <p className="activity-row" key={claim._id}><span>{claim.reportId?.title || "Report unavailable"}</span><StatusBadge>{claim.status}</StatusBadge></p>) : <p className="muted">No claims to show yet.</p>}</div></section>
    </>}
  </main></div>;
}

function useAdminList(endpoint, query) {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const queryKey = JSON.stringify(query);
  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams(Object.entries(JSON.parse(queryKey)).map(([key, value]) => [key, String(value)]));
      const data = await apiRequest(`${endpoint}?${params}`);
      const records = data.reports || data.users || data.claims || [];
      setItems(records);
      setPagination(data.pagination || { page: 1, total: records.length, totalPages: 1 });
      setError("");
    } catch (loadError) { setError(loadError.message); }
    finally { setLoading(false); }
  }, [endpoint, queryKey]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  return { items, setItems, pagination, setPagination, loading, error, setError, load };
}

export function AdminReportsPage() {
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [page, setPage] = useState(1);
  const query = { page, status, type, search };
  const { items: reports, pagination, loading, error, setError, load } = useAdminList("/api/admin/reports", query);
  function apply(event) { event.preventDefault(); setPage(1); setSearch(searchText.trim()); }
  async function moderate(report, action) {
    if (!window.confirm(`Are you sure you want to ${action} this report?`)) return;
    setBusy(report._id); setError(""); setMessage("");
    try { await apiRequest(`/api/admin/reports/${report._id}`, { method: "PATCH", body: { action } }); setMessage("Report updated successfully."); await load(); }
    catch (actionError) { setError(actionError.message); }
    finally { setBusy(""); }
  }
  return <div className="site-shell"><SiteNavbar /><main className="page-container">
    <PageHeading eyebrow="ADMIN WORKSPACE" title="Report management" description="Review submissions, check details, and take moderation action." />
    <form className="filter-panel form-stack" onSubmit={apply}><label>Search reports<input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Item title, city, or state" /></label><div className="form-row"><label>Status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="all">All statuses</option><option value="active">Active</option><option value="under_review">Under review</option><option value="resolved">Resolved</option><option value="removed">Removed</option></select></label><label>Report type<select value={type} onChange={(event) => { setType(event.target.value); setPage(1); }}><option value="all">Lost and found</option><option value="lost">Lost items</option><option value="found">Found items</option></select></label></div><div className="button-row"><button className="button button-primary">Search</button><button type="button" className="button button-outline" onClick={() => { setSearchText(""); setSearch(""); setStatus("all"); setType("all"); setPage(1); }}>Clear filters</button></div></form>
    <Notice>{error}</Notice><Notice tone="success">{message}</Notice><div className="results-heading"><h2>Report results</h2><span className="muted small">{pagination.total || 0} total</span></div>
    {loading ? <div className="loading-panel">Loading reports...</div> : reports.length ? <div className="admin-grid">{reports.map((report) => <article className="panel admin-item" key={report._id}><div className="section-heading"><StatusBadge>{report.type}</StatusBadge><StatusBadge>{report.status}</StatusBadge></div><h3>{report.title}</h3><p className="muted small">{report.category} · {report.city}, {report.state}</p><p className="muted small">Reported by {report.userId?.name || "Unknown member"}</p><Link to={`/reports/${report._id}`}>View details →</Link>{!report.acceptedClaimId && <div className="button-row">{report.status === "active" && <><button className="button button-outline button-small" disabled={busy === report._id} onClick={() => moderate(report, "review")}>Mark for review</button><button className="button button-danger button-small" disabled={busy === report._id} onClick={() => moderate(report, "remove")}>Remove</button></>}{["under_review", "removed"].includes(report.status) && <button className="button button-outline button-small" disabled={busy === report._id} onClick={() => moderate(report, "restore")}>Restore</button>}</div>}</article>)}</div> : <EmptyState title="No reports found"><p className="muted">Try another search or clear the selected filters.</p></EmptyState>}
    {!loading && <Pagination pagination={pagination} onPage={setPage} />}
  </main></div>;
}

export function AdminUsersPage() {
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [role, setRole] = useState("all");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const query = { page, search, status, role };
  const { items: users, pagination, loading, error, setError, load } = useAdminList("/api/admin/users", query);
  function apply(event) { event.preventDefault(); setPage(1); setSearch(searchText.trim()); }
  async function toggleUser(user) {
    const action = user.status === "active" ? "block" : "unblock";
    if (!window.confirm(`Are you sure you want to ${action} ${user.name}?`)) return;
    setBusy(user._id); setError(""); setMessage("");
    try { const data = await apiRequest(`/api/admin/users/${user._id}`, { method: "PATCH", body: { action } }); setMessage(data.message || "Account updated."); await load(); }
    catch (actionError) { setError(actionError.message); }
    finally { setBusy(""); }
  }
  return <div className="site-shell"><SiteNavbar /><main className="page-container">
    <PageHeading eyebrow="ADMIN WORKSPACE" title="User management" description="Review member accounts and manage access when needed." />
    <form className="filter-panel form-stack" onSubmit={apply}><label>Search accounts<input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Member name or email" /></label><div className="form-row"><label>Account status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="all">All statuses</option><option value="active">Active</option><option value="blocked">Blocked</option></select></label><label>Account role<select value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }}><option value="all">All roles</option><option value="user">Members</option><option value="admin">Administrators</option></select></label></div><div className="button-row"><button className="button button-primary">Search</button><button type="button" className="button button-outline" onClick={() => { setSearchText(""); setSearch(""); setStatus("all"); setRole("all"); setPage(1); }}>Clear filters</button></div></form>
    <Notice>{error}</Notice><Notice tone="success">{message}</Notice><div className="results-heading"><h2>Member accounts</h2><span className="muted small">{pagination.total || 0} total</span></div>
    {loading ? <div className="loading-panel">Loading accounts...</div> : users.length ? <div className="admin-grid">{users.map((user) => <article className="panel admin-item" key={user._id}><div className="profile-header"><span>{user.name?.charAt(0) || "?"}</span><div><h3>{user.name}</h3><p className="muted small break-all">{user.email}</p></div></div><div className="badge-row"><StatusBadge>{user.role}</StatusBadge><StatusBadge>{user.status}</StatusBadge></div><p className="muted small">Joined {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "date unavailable"}</p>{user.role === "admin" ? <p className="muted small">Administrator accounts are protected.</p> : <button className={`button ${user.status === "active" ? "button-danger" : "button-outline"} button-block`} disabled={busy === user._id} onClick={() => toggleUser(user)}>{busy === user._id ? "Updating..." : user.status === "active" ? "Block account" : "Restore account"}</button>}</article>)}</div> : <EmptyState title="No accounts found"><p className="muted">Try a different search or account filter.</p></EmptyState>}
    {!loading && <Pagination pagination={pagination} onPage={setPage} />}
  </main></div>;
}

export function AdminClaimsPage() {
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const query = { page, search, status };
  const { items: claims, pagination, loading, error } = useAdminList("/api/admin/claims", query);
  function apply(event) { event.preventDefault(); setPage(1); setSearch(searchText.trim()); }
  return <div className="site-shell"><SiteNavbar /><main className="page-container">
    <PageHeading eyebrow="ADMIN WORKSPACE" title="Claim management" description="Follow ownership requests from submission through handover." />
    <form className="filter-panel form-stack" onSubmit={apply}><label>Search claims<input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Item, claimant, email, or city" /></label><label>Claim status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="all">All statuses</option><option value="pending">Pending</option><option value="accepted">Accepted</option><option value="rejected">Rejected</option><option value="completed">Completed</option></select></label><div className="button-row"><button className="button button-primary">Search claims</button><button type="button" className="button button-outline" onClick={() => { setSearchText(""); setSearch(""); setStatus("all"); setPage(1); }}>Clear filters</button></div></form>
    <Notice>{error}</Notice><div className="results-heading"><h2>Claim requests</h2><span className="muted small">{pagination.total || 0} total</span></div>
    {loading ? <div className="loading-panel">Loading claims...</div> : claims.length ? <div className="admin-grid">{claims.map((claim) => <article className="panel admin-item" key={claim._id}><div className="section-heading"><div><p className="eyebrow">OWNERSHIP REQUEST</p><h3>{claim.reportId?.title || "Report unavailable"}</h3></div><StatusBadge>{claim.status}</StatusBadge></div><p className="muted small">{claim.reportId?.type} · {claim.reportId?.category} · {claim.reportId?.city}, {claim.reportId?.state}</p><div className="form-row"><div className="participant"><strong>Claimant</strong><p>{claim.claimantId?.name || "Unknown"}</p><span className="muted small">{claim.claimantId?.email}</span></div><div className="participant"><strong>Finder</strong><p>{claim.finderId?.name || "Unknown"}</p><span className="muted small">{claim.finderId?.email}</span></div></div><p className="muted small">Submitted {claim.createdAt ? new Date(claim.createdAt).toLocaleString() : "date unavailable"}</p>{claim.reportId?._id && <Link to={`/reports/${claim.reportId._id}`}>View item report →</Link>}</article>)}</div> : <EmptyState title="No claims found"><p className="muted">Try another search or status filter.</p></EmptyState>}
    {!loading && <Pagination pagination={pagination} onPage={setPage} />}
  </main></div>;
}
