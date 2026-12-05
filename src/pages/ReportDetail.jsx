import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../useAuth";
import { EmptyState, Notice, SiteNavbar, StatusBadge } from "../components";
import { claimSchema, firstValidationMessage } from "../validation";

export function ReportDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, status: authStatus } = useAuth();
  const [report, setReport] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [matches, setMatches] = useState([]);
  const [matchesError, setMatchesError] = useState("");
  const [claims, setClaims] = useState([]);
  const [claimsError, setClaimsError] = useState("");
  const [myClaim, setMyClaim] = useState(null);
  const [evidence, setEvidence] = useState("");
  const [claimError, setClaimError] = useState("");
  const [claimMessage, setClaimMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [handoverCode, setHandoverCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [codeExpiresAt, setCodeExpiresAt] = useState("");
  const [verificationCodes, setVerificationCodes] = useState({});
  const [verificationMessage, setVerificationMessage] = useState("");
  const [verificationError, setVerificationError] = useState("");

  const ownerId = typeof report?.userId === "object" ? report.userId?._id : report?.userId;
  const isOwner = Boolean(user?.id && ownerId && String(user.id) === String(ownerId));

  useEffect(() => {
    let active = true;
    apiRequest(`/api/reports/${id}`)
      .then((data) => { if (active) setReport(data.report); })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const loadMyClaim = useCallback(async () => {
    try {
      const data = await apiRequest(`/api/reports/${id}/my-claim`);
      setMyClaim(data.claim || null);
      setClaimError("");
    } catch (loadError) { setClaimError(loadError.message); }
  }, [id]);

  const loadClaims = useCallback(async () => {
    try {
      const data = await apiRequest(`/api/reports/${id}/claims`);
      setClaims(data.claims || []);
      setClaimsError("");
    } catch (loadError) { setClaimsError(loadError.message); }
  }, [id]);

  const loadMatches = useCallback(async () => {
    try {
      const data = await apiRequest(`/api/reports/${id}/matches`);
      setMatches(data.matches || []);
      setMatchesError("");
    } catch (loadError) { setMatchesError(loadError.message); }
  }, [id]);

  useEffect(() => {
    void Promise.resolve().then(() => {
      if (!report || authStatus !== "ready") return;
      if (isOwner) {
        if (report.type === "found") loadClaims();
        loadMatches();
      } else if (user && report.type === "found") {
        loadMyClaim();
      }
    });
  }, [report, authStatus, user, isOwner, loadClaims, loadMatches, loadMyClaim]);

  async function submitClaim(event) {
    event.preventDefault();
    setClaimError(""); setClaimMessage("");
    const validation = claimSchema.safeParse({ evidence });
    if (!validation.success) return setClaimError(firstValidationMessage(validation));
    setBusy("claim");
    try {
      const data = await apiRequest(`/api/reports/${id}/claims`, { method: "POST", body: validation.data });
      setMyClaim(data.claim);
      setEvidence("");
      setClaimMessage("Your ownership claim has been submitted.");
    } catch (submitError) { setClaimError(submitError.message); }
    finally { setBusy(""); }
  }

  async function decideClaim(claimId, action) {
    if (!window.confirm(`Are you sure you want to ${action} this ownership claim?`)) return;
    setBusy(claimId); setClaimsError("");
    try {
      await apiRequest(`/api/claims/${claimId}/decision`, { method: "PATCH", body: { action } });
      await loadClaims();
    } catch (decisionError) { setClaimsError(decisionError.message); }
    finally { setBusy(""); }
  }

  async function generateCode() {
    setBusy("code"); setCodeError(""); setHandoverCode("");
    try {
      const data = await apiRequest(`/api/claims/${myClaim._id}/handover-code`, { method: "POST" });
      setHandoverCode(data.handoverCode);
      setCodeExpiresAt(data.expiresAt);
    } catch (generateError) { setCodeError(generateError.message); }
    finally { setBusy(""); }
  }

  async function verifyHandover(claimId) {
    const code = verificationCodes[claimId] || "";
    if (!/^\d{6}$/.test(code)) return setVerificationError("Enter a valid six-digit handover code.");
    if (!window.confirm("Confirm that the item has been physically handed over?")) return;
    setBusy(claimId); setVerificationError(""); setVerificationMessage("");
    try {
      await apiRequest(`/api/claims/${claimId}/verify`, { method: "POST", body: { code } });
      setVerificationCodes((current) => ({ ...current, [claimId]: "" }));
      setVerificationMessage("Handover verified. This report is now resolved.");
      setReport((current) => ({ ...current, status: "resolved" }));
      await loadClaims();
    } catch (verifyError) { setVerificationError(verifyError.message); }
    finally { setBusy(""); }
  }

  async function removeReport() {
    if (!window.confirm("Remove this report? This cannot be undone.")) return;
    setBusy("delete");
    try {
      await apiRequest(`/api/reports/${id}`, { method: "DELETE" });
      navigate("/my-reports");
    } catch (deleteError) { setError(deleteError.message); setBusy(""); }
  }

  if (loading) return <div className="site-shell"><SiteNavbar /><main className="screen-state">Loading report details...</main></div>;
  if (!report || error) return <div className="site-shell"><SiteNavbar /><main className="screen-state"><h1>{error ? "Unable to load report" : "Report not found"}</h1><Notice>{error || "This report may have been removed or resolved."}</Notice><Link className="button button-primary" to="/reports">Browse reports</Link></main></div>;

  const images = report.images || [];
  return <div className="site-shell"><SiteNavbar /><main className="page-container">
    <Link className="back-link" to="/reports">← Back to reports</Link>
    <div className="detail-grid">
      <section>
        <div className="detail-image">{images.length ? <img src={images[selectedImage]?.url} alt={report.title} /> : <span>📦<small>No images available</small></span>}</div>
        {images.length > 1 && <div className="thumbnail-row">{images.map((image, index) => <button key={image.url || index} className={index === selectedImage ? "thumbnail selected" : "thumbnail"} onClick={() => setSelectedImage(index)} aria-label={`Show image ${index + 1}`}><img src={image.url} alt="" /></button>)}</div>}
      </section>
      <section>
        <div className="badge-row"><StatusBadge>{report.type}</StatusBadge><span className="badge badge-neutral">{report.category}</span><StatusBadge>{report.status}</StatusBadge></div>
        <h1 className="detail-title">{report.title}</h1><p className="detail-description">{report.description}</p>
        {isOwner && <div className="button-row"><Link className="button button-outline" to={`/reports/${id}/edit`}>Edit report</Link><button className="button button-danger" onClick={removeReport} disabled={busy === "delete"}>{busy === "delete" ? "Removing..." : "Remove report"}</button></div>}
        <section className="panel info-panel"><h2>Report information</h2><dl className="info-list">
          <div><dt>Location</dt><dd>{[report.city, report.state, report.country].filter(Boolean).join(", ")}</dd></div>
          <div><dt>Incident date</dt><dd>{report.incidentDate ? new Date(report.incidentDate).toLocaleDateString() : "Not available"}</dd></div>
          <div><dt>Reported by</dt><dd>{report.userId?.name || "Community member"}</dd></div>
          <div><dt>Posted on</dt><dd>{report.createdAt ? new Date(report.createdAt).toLocaleDateString() : "Not available"}</dd></div>
        </dl></section>

        {report.type === "found" && !isOwner && <section className="panel claim-panel">
          <div className="section-heading"><h2>Is this your missing item?</h2>{user && myClaim && <button className="text-button" onClick={loadMyClaim}>Refresh status</button>}</div>
          <p className="muted">Submit an ownership claim and explain details that can help the finder verify the item belongs to you.</p>
          {!user ? <div className="notice notice-info">Log in to submit an ownership claim. <Link to="/login">Log in</Link></div>
            : myClaim?.status === "pending" ? <div className="notice notice-warning">Claim submitted — waiting for approval. <button className="text-button" onClick={loadMyClaim}>Check status</button></div>
            : myClaim?.status === "accepted" ? <div className="claim-status"><p>Your claim has been approved. Generate a handover code and share it with the finder in person.</p><button className="button button-primary" onClick={generateCode} disabled={busy === "code"}>{busy === "code" ? "Generating..." : "Generate handover code"}</button><Notice>{codeError}</Notice>{handoverCode && <div className="code-card"><strong>{handoverCode}</strong><p>Share this code with the finder at handover. Expires {new Date(codeExpiresAt).toLocaleString()}.</p><button className="button button-outline" onClick={() => navigator.clipboard.writeText(handoverCode).catch(() => setCodeError("Clipboard access is unavailable in this browser."))}>Copy code</button></div>}</div>
            : myClaim?.status === "completed" ? <div className="notice notice-success">Handover completed. Your claim is complete.</div>
            : <form className="form-stack" onSubmit={submitClaim}><label>Explain why this item belongs to you<textarea rows={5} maxLength={1500} minLength={10} value={evidence} onChange={(event) => setEvidence(event.target.value)} placeholder="Describe identifying details, unique marks, or other evidence." required /><span className="muted small">{evidence.length}/1500. Do not share passwords or sensitive information.</span></label><Notice>{claimError}</Notice><Notice tone="success">{claimMessage}</Notice><button className="button button-primary" disabled={busy === "claim"}>{busy === "claim" ? "Submitting..." : myClaim?.status === "rejected" ? "Submit a new claim" : "Submit ownership claim"}</button></form>}
        </section>}
      </section>
    </div>

    {isOwner && report.type === "found" && <section className="section-block"><h2>Ownership claims</h2><p className="muted">Review the private evidence provided by claimants.</p><Notice>{claimsError}</Notice>{claims.length ? <div className="stack-list">{claims.map((claim) => <article className="panel" key={claim._id}><div className="section-heading"><div><h3>{claim.claimantId?.name || "Community member"}</h3><p className="muted small">Submitted {claim.createdAt ? new Date(claim.createdAt).toLocaleString() : "date unavailable"}</p></div><StatusBadge>{claim.status}</StatusBadge></div><div className="evidence-box"><strong>Ownership evidence</strong><p>{claim.evidence || "Evidence unavailable."}</p></div>
      {claim.status === "pending" && <div className="button-row"><button className="button button-primary" disabled={busy === claim._id} onClick={() => decideClaim(claim._id, "accept")}>Accept claim</button><button className="button button-danger" disabled={busy === claim._id} onClick={() => decideClaim(claim._id, "reject")}>Reject claim</button></div>}
      {claim.status === "accepted" && <div className="form-stack handover-form"><p>The claimant should generate and share their six-digit code after the physical handover.</p><label>Six-digit handover code<input inputMode="numeric" maxLength={6} value={verificationCodes[claim._id] || ""} onChange={(event) => setVerificationCodes((current) => ({ ...current, [claim._id]: event.target.value.replace(/\D/g, "").slice(0, 6) }))} /></label><button className="button button-primary" disabled={busy === claim._id} onClick={() => verifyHandover(claim._id)}>{busy === claim._id ? "Verifying..." : "Verify handover"}</button></div>}
    </article>)}</div> : <EmptyState title="No ownership claims yet"><p className="muted">Claims submitted by users will appear here.</p></EmptyState>}<Notice>{verificationError}</Notice><Notice tone="success">{verificationMessage}</Notice></section>}

    {isOwner && <section className="section-block"><h2>Potential matches</h2><p className="muted">Similar {report.type === "lost" ? "found" : "lost"} reports that might be related.</p><Notice>{matchesError}</Notice>{matches.length ? <div className="match-list">{matches.map((match) => <article className="panel match-card" key={match.report._id}>{match.report.images?.[0]?.url && <img src={match.report.images[0].url} alt={match.report.title} />}<div><div className="section-heading"><StatusBadge>{match.report.type}</StatusBadge><span className="badge badge-match">{match.matchScore}% match</span></div><h3>{match.report.title}</h3><p className="muted small">{match.report.category} · {match.report.city}, {match.report.state}</p><p>{match.report.description}</p>{match.matchReasons?.map((reason) => <span className="badge badge-neutral reason" key={reason}>{reason}</span>)}<p><Link to={`/reports/${match.report._id}`}>View report →</Link></p></div></article>)}</div> : <EmptyState title="No potential matches found yet"><p className="muted">Similar reports will appear here when available.</p></EmptyState>}</section>}
  </main></div>;
}
