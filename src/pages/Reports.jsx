import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api";
import { PageHeading, Notice, ReportCard, SiteNavbar, EmptyState } from "../components";
import { useAuth } from "../useAuth";
import { firstValidationMessage, reportCategories, reportSchema } from "../validation";

export function ReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [reports, setReports] = useState([]);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [type, setType] = useState(searchParams.get("type") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [city, setCity] = useState(searchParams.get("city") || "");
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = useCallback(async () => {
    const params = new URLSearchParams({ page: String(pagination.page), limit: "9" });
    if (search.trim()) params.set("search", search.trim());
    if (type) params.set("type", type);
    if (category) params.set("category", category);
    if (city.trim()) params.set("city", city.trim());
    try {
      const data = await apiRequest(`/api/reports?${params}`);
      setReports(data.reports || []);
      setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
      setError("");
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, search, type, category, city]);

  useEffect(() => {
    void Promise.resolve().then(loadReports);
  }, [loadReports]);

  function applyFilters(event) {
    event.preventDefault();
    setLoading(true);
    setPagination((current) => ({ ...current, page: 1 }));
    setSearchParams(Object.fromEntries(
      Object.entries({ search: search.trim(), type, category, city: city.trim() }).filter(([, value]) => value)
    ));
  }

  function clearFilters() {
    setLoading(true);
    setSearch(""); setType(""); setCategory(""); setCity("");
    setPagination((current) => ({ ...current, page: 1 }));
    setSearchParams({});
  }

  return <div className="site-shell"><SiteNavbar /><main className="page-container">
    <PageHeading eyebrow="COMMUNITY LOST & FOUND" title="Browse reports" description="Search for lost belongings or help someone find their missing item." />
    <form className="filter-panel filter-grid" onSubmit={applyFilters}>
      <label>Search items<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search reports..." /></label>
      <label>Report type<select value={type} onChange={(event) => { setType(event.target.value); setPagination((current) => ({ ...current, page: 1 })); }}><option value="">All types</option><option value="lost">Lost items</option><option value="found">Found items</option></select></label>
      <label>Category<select value={category} onChange={(event) => { setCategory(event.target.value); setPagination((current) => ({ ...current, page: 1 })); }}><option value="">All categories</option>{reportCategories.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label>City<input value={city} onChange={(event) => setCity(event.target.value)} placeholder="Filter by city" /></label>
      <div className="filter-actions"><button className="button button-primary">Search reports</button><button type="button" className="button button-outline" onClick={clearFilters}>Clear filters</button></div>
    </form>
    <div className="results-heading"><h2>Available reports</h2><span className="muted small">{pagination.total || 0} reports found</span></div>
    {error && <Notice>{error} <button className="text-button" onClick={loadReports}>Try again</button></Notice>}
    {loading ? <div className="loading-panel" aria-live="polite">Loading reports...</div>
      : error ? null
      : reports.length ? <div className="report-grid">{reports.map((report) => <ReportCard key={report._id} report={report} />)}</div>
      : <EmptyState title="No reports found"><p className="muted">Try changing your search or filters.</p></EmptyState>}
    {!loading && <PaginationControl pagination={pagination} onPage={(page) => setPagination((current) => ({ ...current, page }))} />}
  </main></div>;
}

function PaginationControl({ pagination, onPage }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  return <div className="pagination"><button className="button button-outline" disabled={pagination.page <= 1} onClick={() => onPage(pagination.page - 1)}>Previous</button><span>Page {pagination.page} of {pagination.totalPages}</span><button className="button button-outline" disabled={pagination.page >= pagination.totalPages} onClick={() => onPage(pagination.page + 1)}>Next</button></div>;
}

const emptyReport = {
  type: "lost", title: "", description: "", category: "", city: "", state: "", incidentDate: "", privateDetails: "",
};

function validateImages(files) {
  const selected = Array.from(files || []);
  if (selected.length > 3) return "Choose no more than 3 images.";
  for (const file of selected) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return "Only JPG, PNG, and WEBP images are allowed.";
    if (file.size > 5 * 1024 * 1024) return "Each image must be 5 MB or smaller.";
  }
  return "";
}

export function NewReportPage() {
  const [form, setForm] = useState(emptyReport);
  const [images, setImages] = useState([]);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [loading, setLoading] = useState(false);
  const [imageError, setImageError] = useState("");
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setError(""); setWarning("");
    const validation = reportSchema.safeParse(form);
    if (!validation.success) return setError(firstValidationMessage(validation));

    setLoading(true);
    try {
      const data = await apiRequest("/api/reports", { method: "POST", body: validation.data });
      const id = data.report?.id;
      if (!id) throw new Error("Report was created, but the API did not return its ID.");
      if (images.length) {
        const formData = new FormData();
        images.forEach((image) => formData.append("images", image));
        try {
          await apiRequest(`/api/reports/${id}/images`, { method: "POST", body: formData });
        } catch (uploadError) {
          setWarning(`Your report was created, but image upload failed: ${uploadError.message} Do not submit the report again.`);
          return;
        }
      }
      navigate(`/reports/${id}`);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  }

  function changeImages(event) {
    const selected = Array.from(event.target.files || []);
    const validationError = validateImages(selected);
    setImageError(validationError);
    setImages(validationError ? [] : selected);
    if (validationError) event.target.value = "";
  }

  return <div className="site-shell"><SiteNavbar /><main className="page-container narrow-container">
    <PageHeading eyebrow="COMMUNITY REPORT" title="Report an item" description="Share details so the community can help reunite an item with its owner." />
    <form className="panel form-stack" onSubmit={submit} noValidate>
      <fieldset className="form-fieldset"><legend>What are you reporting?</legend><div className="choice-row">
        {["lost", "found"].map((item) => <button key={item} type="button" className={`choice-button ${form.type === item ? "selected" : ""}`} onClick={() => setForm({ ...form, type: item })}>I {item === "lost" ? "lost" : "found"} something</button>)}
      </div></fieldset>
      <label>Item title<input minLength={3} maxLength={100} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Example: Black Samsung phone" required /></label>
      <label>Description<textarea rows={4} minLength={10} maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Describe the item and where it was lost or found..." required /></label>
      <label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required><option value="">Choose a category</option>{reportCategories.map((item) => <option key={item}>{item}</option>)}</select></label>
      <div className="form-row"><label>City<input minLength={2} maxLength={80} value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} required /></label><label>State<input minLength={2} maxLength={80} value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} required /></label></div>
      <label>Date lost / found<input type="date" max={new Date().toISOString().slice(0, 10)} value={form.incidentDate} onChange={(event) => setForm({ ...form, incidentDate: event.target.value })} required /></label>
      <label className="private-field">Private ownership verification details<p className="muted small">Only the finder can see this information. Add identifying details a genuine owner would know.</p><textarea rows={3} minLength={5} maxLength={1000} value={form.privateDetails} onChange={(event) => setForm({ ...form, privateDetails: event.target.value })} required /></label>
      <label>Item photos (optional)<span className="muted small">Up to 3 JPG, PNG, or WEBP images; 5 MB each.</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={changeImages} /></label>
      {images.length > 0 && <p className="muted small">{images.length} image(s) selected</p>}
      <Notice>{error || imageError}</Notice>
      <Notice tone="warning">{warning}</Notice>
      {warning && <Link className="button button-outline" to="/my-reports">Open my reports</Link>}
      <button className="button button-primary button-block" disabled={loading || Boolean(warning)}>{loading ? "Submitting report..." : "Submit report"}</button>
    </form>
  </main></div>;
}

export function EditReportPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: "", description: "", category: "", city: "", state: "", country: "India", incidentDate: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await apiRequest(`/api/reports/${id}`);
        const report = data.report;
        const ownerId = typeof report.userId === "object" ? report.userId?._id : report.userId;
        if (String(ownerId) !== String(user?.id)) throw new Error("You do not own this report.");
        if (report.status !== "active") throw new Error("Only active reports can be edited.");
        if (active) setForm({
          title: report.title || "", description: report.description || "", category: report.category || "",
          city: report.city || "", state: report.state || "", country: report.country || "India",
          incidentDate: report.incidentDate ? new Date(report.incidentDate).toISOString().slice(0, 10) : "",
        });
      } catch (loadError) { if (active) setError(loadError.message); }
      finally { if (active) setLoading(false); }
    }
    load();
    return () => { active = false; };
  }, [id, user?.id]);

  async function submit(event) {
    event.preventDefault(); setError("");
    const data = {
      title: form.title.trim(), description: form.description.trim(), category: form.category,
      city: form.city.trim(), state: form.state.trim(), country: form.country.trim(), incidentDate: form.incidentDate,
    };
    const required = reportSchema.pick({ title: true, description: true, category: true, city: true, state: true, incidentDate: true });
    const validation = required.safeParse({ ...data, type: "lost", privateDetails: "valid" });
    if (!validation.success) return setError(firstValidationMessage(validation));
    setSaving(true);
    try { await apiRequest(`/api/reports/${id}`, { method: "PATCH", body: data }); navigate(`/reports/${id}`); }
    catch (saveError) { setError(saveError.message); }
    finally { setSaving(false); }
  }

  if (loading) return <div className="site-shell"><SiteNavbar /><main className="screen-state">Loading report...</main></div>;
  if (error && !form.title) return <div className="site-shell"><SiteNavbar /><main className="page-container"><Notice>{error}</Notice><Link to="/my-reports">Back to my reports</Link></main></div>;
  return <div className="site-shell"><SiteNavbar /><main className="page-container narrow-container"><Link className="back-link" to={`/reports/${id}`}>← Back to report</Link><PageHeading eyebrow="YOUR REPORT" title="Edit report" description="Update information about your lost or found item." />
    <form className="panel form-stack" onSubmit={submit} noValidate>
      <label>Report title<input minLength={3} maxLength={100} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></label>
      <label>Description<textarea rows={5} minLength={10} maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></label>
      <label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required><option value="">Choose a category</option>{reportCategories.map((item) => <option key={item}>{item}</option>)}</select></label>
      <div className="form-row"><label>City<input value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} required /></label><label>State<input value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} required /></label></div>
      <label>Country<input value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} required /></label>
      <label>Incident date<input type="date" max={new Date().toISOString().slice(0, 10)} value={form.incidentDate} onChange={(event) => setForm({ ...form, incidentDate: event.target.value })} required /></label>
      <Notice>{error}</Notice><button className="button button-primary" disabled={saving}>{saving ? "Saving..." : "Save changes"}</button>
    </form>
  </main></div>;
}
