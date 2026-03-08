// src/components/Navbar.jsx

import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { logoutUser } from "../firebase/auth";
import RoleBadge from "./RoleBadge";

export default function Navbar({ searchQuery, setSearchQuery }) {
  const { user, isAdmin, isAuthor, role } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logoutUser();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <div className="navbar-logo">◈ AURA</div>

      {setSearchQuery && (
        <div className="navbar-search">
          <span className="search-icon">⌕</span>
          <input
            type="text"
            placeholder="Search songs, artists…"
            value={searchQuery || ""}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      )}

      <div className="navbar-actions">
        {user && (
          <div className="navbar-user-pill">
            <span className="navbar-user" title={user.email}>{user.email}</span>
            <RoleBadge role={role} size="sm" />
          </div>
        )}

        {/* Upload — visible to authors + admins */}
        {isAuthor && (
          <Link to="/upload">
            <button className="btn-ghost navbar-btn-upload" title="Upload a song">
              ↑ Upload
            </button>
          </Link>
        )}

        {/* Admin panel — admins only */}
        {isAdmin && (
          <Link to="/admin">
            <button className="btn-ghost navbar-btn-admin" title="Admin panel">
              ⚙ Admin
            </button>
          </Link>
        )}

        <button className="btn-ghost" onClick={handleLogout}>Sign Out</button>
      </div>
    </nav>
  );
}
