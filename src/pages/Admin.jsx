// src/pages/Admin.jsx
// Admin only — full panel with two tabs:
//   1. Add Song  (same as before)
//   2. Manage Users  (assign roles to any user)

import { useState, useRef, useCallback, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { addSong } from "../firebase/songs";
import { uploadFile } from "../firebase/storage";
import { ADMIN_EMAILS } from "../firebase/admins";
import { ROLES, ROLE_BADGES, fetchAllUsers, setUserRole } from "../firebase/roles";
import RoleBadge from "../components/RoleBadge";

// ─── helpers ──────────────────────────────────────────────────────────────────

const EMPTY_FORM = { title: "", artist: "", lyrics: "", duration: "" };

const getAudioDuration = (file) =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.addEventListener("loadedmetadata", () => {
      const total = Math.floor(audio.duration);
      const m = Math.floor(total / 60);
      const s = (total % 60).toString().padStart(2, "0");
      URL.revokeObjectURL(url);
      resolve(`${m}:${s}`);
    });
    audio.addEventListener("error", () => { URL.revokeObjectURL(url); resolve(""); });
    audio.src = url;
  });

// ─── DropZone ─────────────────────────────────────────────────────────────────

function DropZone({ label, accept, file, onFile, icon, hint, dragActive, onDragOver, onDragLeave, onDrop }) {
  const inputRef = useRef(null);
  return (
    <div
      className={"dropzone" + (dragActive ? " dropzone--active" : "") + (file ? " dropzone--filled" : "")}
      onClick={() => inputRef.current && inputRef.current.click()}
      onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}
      role="button" tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && inputRef.current && inputRef.current.click()}
    >
      <input ref={inputRef} type="file" accept={accept} style={{ display: "none" }}
        onChange={(e) => e.target.files && e.target.files[0] && onFile(e.target.files[0])} />
      {file ? (
        <div className="dropzone-filled">
          <span className="dropzone-file-icon">{icon}</span>
          <div className="dropzone-file-info">
            <span className="dropzone-filename">{file.name}</span>
            <span className="dropzone-filesize">{(file.size / (1024 * 1024)).toFixed(2)} MB</span>
          </div>
          <button className="dropzone-clear"
            onClick={(e) => { e.stopPropagation(); onFile(null); }} title="Remove">✕</button>
        </div>
      ) : (
        <div className="dropzone-empty">
          <span className="dropzone-empty-icon">{icon}</span>
          <span className="dropzone-label">{label}</span>
          <span className="dropzone-hint">{hint}</span>
        </div>
      )}
    </div>
  );
}

// ─── UploadProgress ───────────────────────────────────────────────────────────

function UploadProgress({ label, progress, done }) {
  return (
    <div className="upload-progress-row">
      <span className="upload-progress-label">{label}</span>
      <div className="upload-progress-bar-wrap">
        <div className={"upload-progress-fill" + (done ? " upload-progress-fill--done" : "")}
          style={{ width: progress + "%" }} />
      </div>
      <span className="upload-progress-pct">{done ? "✓" : progress + "%"}</span>
    </div>
  );
}

// ─── AddSongTab ───────────────────────────────────────────────────────────────

function AddSongTab() {
  const [form, setForm]                   = useState(EMPTY_FORM);
  const [audioFile, setAudioFile]         = useState(null);
  const [coverFile, setCoverFile]         = useState(null);
  const [audioUrl, setAudioUrl]           = useState("");
  const [coverUrl, setCoverUrl]           = useState("");
  const [inputMode, setInputMode]         = useState("file");
  const [audioProgress, setAudioProgress] = useState(0);
  const [coverProgress, setCoverProgress] = useState(0);
  const [uploading, setUploading]         = useState(false);
  const [audioDone, setAudioDone]         = useState(false);
  const [coverDone, setCoverDone]         = useState(false);
  const [status, setStatus]               = useState(null);
  const [audioDragActive, setAudioDragActive] = useState(false);
  const [coverDragActive, setCoverDragActive] = useState(false);
  const [coverPreview, setCoverPreview]       = useState(null);

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleAudioFile = useCallback(async (file) => {
    setAudioFile(file); setAudioDone(false); setAudioProgress(0);
    if (file) { const dur = await getAudioDuration(file); if (dur) setForm((p) => ({ ...p, duration: dur })); }
  }, []);

  const handleCoverFile = useCallback((file) => {
    setCoverFile(file); setCoverDone(false); setCoverProgress(0);
    if (file) { const r = new FileReader(); r.onload = (e) => setCoverPreview(e.target.result); r.readAsDataURL(file); }
    else setCoverPreview(null);
  }, []);

  const makeDrag = (setActive, onFile) => ({
    onDragOver: (e) => { e.preventDefault(); setActive(true); },
    onDragLeave: () => setActive(false),
    onDrop: (e) => { e.preventDefault(); setActive(false); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) onFile(f); },
  });

  const reset = () => {
    setForm(EMPTY_FORM); setAudioFile(null); setCoverFile(null);
    setAudioUrl(""); setCoverUrl(""); setAudioProgress(0); setCoverProgress(0);
    setAudioDone(false); setCoverDone(false); setCoverPreview(null); setStatus(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setStatus(null);
    if (!form.title.trim() || !form.artist.trim()) { setStatus({ type: "error", message: "Title and artist are required." }); return; }
    let finalAudioUrl = inputMode === "url" ? audioUrl.trim() : "";
    let finalCoverUrl = inputMode === "url" ? coverUrl.trim() : "";
    if (inputMode === "file" && !audioFile && !finalAudioUrl) { setStatus({ type: "error", message: "Please provide an audio file or URL." }); return; }

    setUploading(true);
    try {
      if (inputMode === "file" && audioFile) { finalAudioUrl = await uploadFile(audioFile, "audio", (p) => setAudioProgress(p)); setAudioDone(true); }
      if (inputMode === "file" && coverFile) { finalCoverUrl = await uploadFile(coverFile, "covers", (p) => setCoverProgress(p)); setCoverDone(true); }
      await addSong({ title: form.title.trim(), artist: form.artist.trim(), audioUrl: finalAudioUrl, coverUrl: finalCoverUrl, duration: form.duration.trim(), lyrics: form.lyrics.trim() });
      setStatus({ type: "success", message: '"' + form.title + '" added to the library!' });
      reset();
    } catch (err) {
      setStatus({ type: "error", message: err.message.includes("not configured") ? "Cloudinary is not set up. Add VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET to .env" : "Upload failed: " + err.message });
    } finally { setUploading(false); }
  };

  return (
    <div>
      {status && <div className={status.type === "success" ? "auth-success" : "auth-error"} style={{ marginBottom: 20 }}>{status.message}</div>}

      <form onSubmit={handleSubmit}>
        <div className="admin-form-grid">
          <div className="form-group">
            <label>Song Title *</label>
            <input name="title" type="text" placeholder="e.g. Blinding Lights" value={form.title} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Artist *</label>
            <input name="artist" type="text" placeholder="e.g. The Weeknd" value={form.artist} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Duration <span className="label-hint">— auto-detected from file</span></label>
            <input name="duration" type="text" placeholder="e.g. 3:45" value={form.duration} onChange={handleChange} />
          </div>
        </div>

        <div className="mode-toggle">
          <button type="button" className={"mode-btn" + (inputMode === "file" ? " mode-btn--active" : "")} onClick={() => setInputMode("file")}>📁 Upload Files</button>
          <button type="button" className={"mode-btn" + (inputMode === "url" ? " mode-btn--active" : "")} onClick={() => setInputMode("url")}>🔗 Use URLs</button>
        </div>

        {inputMode === "file" && (
          <div className="upload-grid">
            <div>
              <label style={{ marginBottom: 8 }}>Audio File <span className="label-hint">MP3, WAV, OGG, FLAC, M4A</span></label>
              <DropZone label="Drop audio file here" accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a"
                file={audioFile} onFile={handleAudioFile} icon="🎵" hint="or tap to browse — works on mobile"
                dragActive={audioDragActive} {...makeDrag(setAudioDragActive, handleAudioFile)} />
              {uploading && audioFile && <UploadProgress label="Uploading audio…" progress={audioProgress} done={audioDone} />}
            </div>
            <div>
              <label style={{ marginBottom: 8 }}>Cover Image <span className="label-hint">JPG, PNG, WEBP</span></label>
              <DropZone label="Drop cover image here" accept="image/*" file={coverFile} onFile={handleCoverFile}
                icon="🖼" hint="or tap to browse" dragActive={coverDragActive} {...makeDrag(setCoverDragActive, handleCoverFile)} />
              {coverPreview && <div className="cover-preview-wrap"><img src={coverPreview} alt="Preview" className="cover-preview-img" /></div>}
              {uploading && coverFile && <UploadProgress label="Uploading cover…" progress={coverProgress} done={coverDone} />}
            </div>
          </div>
        )}

        {inputMode === "url" && (
          <div className="admin-form-grid">
            <div className="form-group">
              <label>Audio URL</label>
              <input type="url" placeholder="https://… (mp3 or stream)" value={audioUrl} onChange={(e) => setAudioUrl(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Cover Image URL</label>
              <input type="url" placeholder="https://… (jpg or png)" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} />
            </div>
          </div>
        )}

        <div className="form-group" style={{ marginTop: 8 }}>
          <label>Lyrics</label>
          <textarea name="lyrics" placeholder="Paste the full lyrics here…" value={form.lyrics} onChange={handleChange} style={{ minHeight: 140 }} />
        </div>

        <div className="admin-submit-row">
          <button type="submit" className="btn-primary" disabled={uploading}>
            {uploading ? <span className="btn-loading"><span className="btn-spinner" /> Uploading…</span> : "Add Song to Library"}
          </button>
          {!uploading && <button type="button" className="btn-ghost" onClick={reset}>Clear Form</button>}
        </div>
      </form>
    </div>
  );
}

// ─── ManageUsersTab ───────────────────────────────────────────────────────────

function ManageUsersTab() {
  const { user: currentUser } = useAuth();
  const [users, setUsers]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(null); // uid of row being saved
  const [message, setMessage]   = useState(null);

  useEffect(() => {
    fetchAllUsers()
      .then(setUsers)
      .catch((err) => {
        console.error("fetchAllUsers error:", err);
        const isPermission = err.code === "permission-denied" || (err.message && err.message.includes("permission"));
        setMessage({
          type: "error",
          text: isPermission
            ? 'Permission denied — update your Firestore rules (see below) and make sure your user document has role: "admin" in Firestore.'
            : "Failed to load users: " + (err.message || err.code || "unknown error"),
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleRoleChange = async (uid, newRole) => {
    setSaving(uid);
    setMessage(null);
    try {
      await setUserRole(uid, newRole);
      setUsers((prev) => prev.map((u) => u.uid === uid ? { ...u, role: newRole } : u));
      setMessage({ type: "success", text: "Role updated successfully." });
    } catch (err) {
      setMessage({ type: "error", text: "Failed to update role: " + err.message });
    } finally {
      setSaving(null);
    }
  };

  if (loading) return <div className="loading-screen" style={{ minHeight: 200 }}><div className="spinner" /></div>;

  return (
    <div>
      {message && (
        <div className={message.type === "success" ? "auth-success" : "auth-error"} style={{ marginBottom: 16 }}>
          {message.text}
        </div>
      )}

      <div className="users-table-wrap">
        <table className="users-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Current Role</th>
              <th>Assign Role</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.uid} className={u.uid === currentUser.uid ? "users-table-self" : ""}>
                <td>
                  <div className="users-table-email">
                    <span>{u.email}</span>
                    {u.uid === currentUser.uid && (
                      <span className="users-table-you">you</span>
                    )}
                  </div>
                </td>
                <td>
                  <RoleBadge role={u.role || "user"} size="sm" />
                  {(!u.role || u.role === "user") && (
                    <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>user</span>
                  )}
                </td>
                <td>
                  <div className="role-select-row">
                    {Object.values(ROLES).map((r) => {
                      const b = ROLE_BADGES[r];
                      const isActive = (u.role || "user") === r;
                      return (
                        <button
                          key={r}
                          className={"role-pick-btn" + (isActive ? " role-pick-btn--active" : "")}
                          style={isActive && b ? {
                            borderColor: b.border,
                            background:  b.bg,
                            color:       b.color,
                          } : {}}
                          onClick={() => !isActive && handleRoleChange(u.uid, r)}
                          disabled={saving === u.uid || isActive}
                          title={"Set role: " + r}
                        >
                          {b ? b.icon : "○"} {r}
                          {saving === u.uid && !isActive ? " …" : ""}
                        </button>
                      );
                    })}
                  </div>
                </td>
                <td style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* <div className="glass" style={{ padding: "14px 18px", marginTop: 20 }}>
        <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.8 }}>
          {Object.values(ROLES).map((r) => {
            const b = ROLE_BADGES[r];
            return (
              <span key={r} style={{ marginRight: 20 }}>
                {b ? <span style={{ color: b.color }}>{b.icon} {b.label}</span> : <span style={{ color: "var(--text-muted)" }}>○ user</span>}
                {" — "}
                {r === "admin"    && "Full access, manage users, upload songs"}
                {r === "author"   && "Can upload songs via /upload page"}
                {r === "verified" && "Trusted listener with verified badge"}
                {r === "user"     && "Default role, listen only"}
              </span>
            );
          })}
        </div>
      </div> */}

      {/* Firestore rules reminder */}
      {/* <div className="glass" style={{ padding: "18px 20px", marginTop: 16, borderColor: "rgba(0,229,255,0.15)" }}>
        <div className="section-title" style={{ marginBottom: 10, color: "var(--neon-cyan)" }}>
          🔐 Required Firestore Rules
        </div>
        <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: 1.7, marginBottom: 10 }}>
          If you see "Failed to load users", paste these rules in{" "}
          <strong style={{ color: "var(--text-primary)" }}>Firebase Console → Firestore → Rules</strong> and publish:
        </p>
        <pre className="rules-codeblock">{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isAuth() { return request.auth != null; }
    function callerRole() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
    }
    function isAdmin() { return isAuth() && callerRole() == "admin"; }
    function isAuthor() { return isAuth() && (callerRole() == "admin" || callerRole() == "author"); }

    match /songs/{songId} {
      allow read:   if isAuth();
      allow create: if isAuthor();
      allow update: if isAuthor();
      allow delete: if isAdmin();
    }

    match /users/{userId} {
      allow read:   if isAuth() && (request.auth.uid == userId || isAdmin());
      allow create: if isAuth() && request.auth.uid == userId;
      allow update: if isAuth() && (request.auth.uid == userId || isAdmin());
      allow delete: if isAdmin();
    }
  }
}`}</pre>
        <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: 10 }}>
          Also make sure your Firestore user document has{" "}
          <code style={{ color: "var(--neon-cyan)" }}>role: "admin"</code> set manually for your account.
        </p>
      </div> */}
    </div>
  );
}

// ─── Admin (main) ─────────────────────────────────────────────────────────────

export default function Admin() {
  const { user, role } = useAuth();
  const [activeTab, setActiveTab] = useState("songs");

  return (
    <div style={{ minHeight: "100vh", position: "relative", zIndex: 1 }}>
      <nav className="navbar">
        <div className="navbar-logo">◈ AURA</div>
        <div className="navbar-actions">
          <RoleBadge role={role} size="sm" />
          <span className="navbar-user" title={user && user.email}>{user && user.email}</span>
          <Link to="/"><button className="btn-ghost">← Back to App</button></Link>
        </div>
      </nav>

      <div className="admin-page" style={{ maxWidth: 860 }}>
        <div className="admin-header">
          <h1 className="gradient-text">Admin Panel</h1>
          <p>Manage songs and user roles</p>
        </div>

        {/* Allowed admins info */}
        <div className="glass admin-info-bar" style={{ marginBottom: 20 }}>
          <span className="admin-info-icon">🛡</span>
          <div>
            <div style={{ fontSize: "0.8rem", fontWeight: 600, marginBottom: 2 }}>Restricted Access</div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
              Authorised:{" "}
              {ADMIN_EMAILS.map((e) => <code key={e} className="admin-email-chip">{e}</code>)}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="admin-tabs">
          <button
            className={"admin-tab" + (activeTab === "songs" ? " admin-tab--active" : "")}
            onClick={() => setActiveTab("songs")}
          >
            🎵 Add Song
          </button>
          <button
            className={"admin-tab" + (activeTab === "users" ? " admin-tab--active" : "")}
            onClick={() => setActiveTab("users")}
          >
            👥 Manage Users
          </button>
        </div>

        <div className="glass admin-form-card">
          {activeTab === "songs" && <AddSongTab />}
          {activeTab === "users" && <ManageUsersTab />}
        </div>

        {/* {activeTab === "songs" && (
          <div className="glass" style={{ padding: 20, marginTop: 20, marginBottom: 40 }}>
            <div className="section-title" style={{ marginBottom: 12 }}>☁️ Cloudinary Setup</div>
            <p style={{ fontSize: "0.83rem", color: "var(--text-secondary)", lineHeight: 2 }}>
              <strong style={{ color: "var(--neon-cyan)" }}>1.</strong> Sign up free at{" "}
              <a href="https://cloudinary.com" target="_blank" rel="noreferrer" style={{ color: "var(--neon-cyan)" }}>cloudinary.com</a> — no credit card.<br />
              <strong style={{ color: "var(--neon-cyan)" }}>2.</strong> Settings → Upload → Add upload preset → Signing Mode: <strong style={{ color: "var(--text-primary)" }}>Unsigned</strong> → Save.<br />
              <strong style={{ color: "var(--neon-cyan)" }}>3.</strong> Add to <code style={{ color: "var(--neon-cyan)" }}>.env</code>:{" "}
              <code style={{ color: "var(--neon-green)" }}>VITE_CLOUDINARY_CLOUD_NAME</code> and{" "}
              <code style={{ color: "var(--neon-green)" }}>VITE_CLOUDINARY_UPLOAD_PRESET</code><br />
              <strong style={{ color: "var(--neon-cyan)" }}>4.</strong> To add more admins, edit{" "}
              <code style={{ color: "var(--neon-cyan)" }}>src/firebase/admins.js</code>
            </p>
          </div>
        )} */}
      </div>
    </div>
  );
}
