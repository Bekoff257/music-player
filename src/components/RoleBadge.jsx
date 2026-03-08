// src/components/RoleBadge.jsx
// Renders a styled role badge given a role string.
// Usage: <RoleBadge role="author" />  or  <RoleBadge role={userData.role} />

import { getBadge } from "../firebase/roles";

export default function RoleBadge({ role, size = "md" }) {
  const badge = getBadge(role);
  if (!badge) return null; // "user" role gets no badge

  const sizes = {
    sm: { fontSize: "0.6rem",  padding: "2px 7px",  iconSize: "0.65rem" },
    md: { fontSize: "0.68rem", padding: "3px 10px", iconSize: "0.75rem" },
    lg: { fontSize: "0.8rem",  padding: "5px 14px", iconSize: "0.9rem"  },
  };
  const s = sizes[size] || sizes.md;

  return (
    <span
      className="role-badge"
      style={{
        "--badge-color":  badge.color,
        "--badge-bg":     badge.bg,
        "--badge-border": badge.border,
        fontSize:    s.fontSize,
        padding:     s.padding,
      }}
      title={badge.label}
    >
      <span style={{ fontSize: s.iconSize }}>{badge.icon}</span>
      {badge.label}
    </span>
  );
}
