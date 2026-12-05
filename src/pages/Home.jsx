import { Link } from "react-router-dom";
import { Footer, PageHeading, SiteNavbar } from "../components";

const categories = [
  ["📱", "Electronics", "Phones, laptops & more"],
  ["🎒", "Bags & Accessories", "Bags, wallets, watches"],
  ["🪪", "Documents", "ID cards, certificates"],
  ["🔑", "Personal Items", "Keys, bottles & others"],
];

export function HomePage() {
  return <div className="site-shell">
    <SiteNavbar landing />
    <main>
      <section className="hero-section">
        <div className="hero-copy">
          <span className="pill"><span className="live-dot" /> One platform. A better way to reconnect.</span>
          <h1>Lost something?<span>Let’s find it.</span></h1>
          <p>A lost item can mean a lot. Report it, discover potential matches, and help belongings find their way back home.</p>
          <div className="hero-actions"><Link className="button button-primary button-large" to="/register">Report an item <span>→</span></Link><a className="button button-outline button-large" href="#categories">Explore categories</a></div>
          <div className="check-list"><span>✓ Easy reporting</span><span>✓ Smart matching</span><span>✓ Secure claims</span></div>
        </div>
        <div className="activity-card">
          <div className="activity-heading"><div><strong>Community activity</strong><p className="muted small">Every report brings a chance to reconnect</p></div><span className="badge badge-active">● Active</span></div>
          <div className="activity-types"><div><span>🔎</span><strong>Lost</strong><p>Report what you’re missing</p></div><div className="activity-found"><span>🤝</span><strong>Found</strong><p>Help someone find it</p></div></div>
          <div className="match-preview"><div className="activity-heading"><strong>How matching helps</strong><span className="accent small">Smart matching</span></div><div className="match-pair"><span>📱</span><div><strong>Black smartphone</strong><p className="muted small">Example lost report</p></div><b>↔</b><span>📱</span></div><p className="match-note">Potential matches are suggested using item details and location.</p></div>
        </div>
      </section>

      <section className="section section-soft" id="categories">
        <div className="section-heading"><div><p className="eyebrow">FIND WHAT YOU NEED</p><h2>Explore by category</h2><p className="muted">Start with the type of item you’re looking for.</p></div><span className="muted small">Filter categories in the reports section.</span></div>
        <div className="category-grid">{categories.map(([icon, name, desc]) => <Link className="category-card" to={`/reports?category=${encodeURIComponent(name === "Bags & Accessories" ? "Bags" : name === "Personal Items" ? "Other" : name)}`} key={name}><span className="category-icon">{icon}</span><strong>{name}</strong><p className="muted small">{desc}</p><span className="accent">Explore →</span></Link>)}</div>
      </section>

      <section className="section" id="how-it-works"><PageHeading eyebrow="SIMPLE PROCESS" title="From lost to found" description="A straightforward process designed to make reconnecting easier and safer." level={2} /><div className="steps-grid">{[["01", "Report an item", "Lost something or found an item? Share a few details and a photo."], ["02", "Find a possible match", "Browse reports and let our matching system help identify potential matches."], ["03", "Verify and reconnect", "Submit an ownership claim and complete a secure handover."]].map(([number, title, description]) => <article className="step-card" key={number}><span>{number}</span><h3>{title}</h3><p className="muted">{description}</p></article>)}</div></section>

      <section className="cta-section" id="about"><p className="eyebrow">A LITTLE HELP GOES A LONG WAY</p><h2>Someone’s looking for what you’ve found.</h2><p>Take a moment to report a found item. It could make someone’s day.</p><Link className="button button-primary button-large" to="/register">Get started →</Link></section>
    </main>
    <Footer />
  </div>;
}
