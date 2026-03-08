// src/pages/Forbidden.jsx

import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import RoleBadge from "../components/RoleBadge";

export default function Forbidden() {
  const { user, role } = useAuth();

  return (
    <div className="auth-page">
      <div className="glass auth-card" style={{ textAlign: "center" }}>
        <div style={{ fontSize: "3.5rem", marginBottom: 16 }}>🔒</div>

        <h2 className="auth-title" style={{ textAlign: "center", fontSize: "1.4rem" }}>
          Access Denied
        </h2>

        <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", lineHeight: 1.7, marginBottom: 16 }}>
          You don't have permission to view this page.
        </p>

        {user && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, marginBottom: 28 }}>
            <span style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>{user.email}</span>
            <RoleBadge role={role} size="md" />
            {(!role || role === "user") && (
              <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: 4 }}>
                Role: user — contact an admin to request access
              </span>
            )}
          </div>
        )}

        <Link to="/">
          <button className="btn-primary">← Back to App</button>
        </Link>
      </div>
    </div>
  );
}
