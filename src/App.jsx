import { useEffect } from "react";
import { BrowserRouter, Link, Route, Routes, useNavigate } from "react-router-dom";
import { AuthProvider, RequireAuth } from "./auth";
import { useAuth } from "./useAuth";
import { SiteNavbar } from "./components";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import { HomePage } from "./pages/Home";
import { ReportDetailPage } from "./pages/ReportDetail";
import { EditReportPage, NewReportPage, ReportsPage } from "./pages/Reports";
import {
  AdminClaimsPage,
  AdminOverviewPage,
  AdminReportsPage,
  AdminUsersPage,
  DashboardPage,
  MyReportsPage,
  ProfilePage,
} from "./pages/Workspace";

function LandingRoute() {
  const { user, status, authError, refreshUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (status === "ready" && user) {
      navigate(user.role === "admin" ? "/admin" : "/dashboard", { replace: true });
    }
  }, [status, user, navigate]);

  if (status === "loading" || (status === "ready" && user)) {
    return <main className="screen-state" aria-live="polite">Checking your account...</main>;
  }
  if (status === "error") {
    return <div className="site-shell"><SiteNavbar landing /><main className="screen-state error-state"><h1>We couldn’t verify your account</h1><p>{authError}</p><button className="button button-primary" onClick={refreshUser}>Try again</button></main></div>;
  }
  return <HomePage />;
}

function NotFoundPage() {
  return <main className="screen-state"><h1>Page not found</h1><p className="muted">The page you’re looking for doesn’t exist.</p><Link className="button button-primary" to="/">Go home</Link></main>;
}

function AppRoutes() {
  return <Routes>
    <Route path="/" element={<LandingRoute />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/reports" element={<ReportsPage />} />
    <Route path="/reports/new" element={<RequireAuth memberOnly><NewReportPage /></RequireAuth>} />
    <Route path="/reports/:id" element={<ReportDetailPage />} />
    <Route path="/reports/:id/edit" element={<RequireAuth memberOnly><EditReportPage /></RequireAuth>} />
    <Route path="/dashboard" element={<RequireAuth memberOnly><DashboardPage /></RequireAuth>} />
    <Route path="/my-reports" element={<RequireAuth memberOnly><MyReportsPage /></RequireAuth>} />
    <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
    <Route path="/admin" element={<RequireAuth adminOnly><AdminOverviewPage /></RequireAuth>} />
    <Route path="/admin/reports" element={<RequireAuth adminOnly><AdminReportsPage /></RequireAuth>} />
    <Route path="/admin/users" element={<RequireAuth adminOnly><AdminUsersPage /></RequireAuth>} />
    <Route path="/admin/claims" element={<RequireAuth adminOnly><AdminClaimsPage /></RequireAuth>} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes>;
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter>;
}
