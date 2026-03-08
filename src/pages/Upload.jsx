// src/pages/Upload.jsx
// Available to role: "author" and "admin"
// Authors can add songs to the library just like admin, but cannot manage users.

import { useState, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { addSong } from "../firebase/songs";
import { uploadFile } from "../firebase/storage";
import RoleBadge from "../components/RoleBadge";
import Navbar from "../components/Navbar";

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

export default function Upload() {
  const { user, role } = useAuth();
  const [form, setForm]           = useState(EMPTY_FORM);
  const [audioFile, setAudioFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [audioProgress, setAudioProgress] = useState(0);
  const [coverProgress, setCoverProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [audioDone, setAudioDone] = useState(false);
  const [coverDone, setCoverDone] = useState(false);
  const [status, setStatus]       = useState(null);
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
    setAudioProgress(0); setCoverProgress(0); setAudioDone(false); setCoverDone(false);
    setCoverPreview(null); setStatus(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    if (!form.title.trim() || !form.artist.trim()) { setStatus({ type: "error", message: "Title and artist are required." }); return; }
    if (!audioFile) { setStatus({ type: "error", message: "Please select an audio file to upload." }); return; }

    setUploading(true);
    try {
      const finalAudioUrl = await uploadFile(audioFile, "audio", (p) => setAudioProgress(p));
      setAudioDone(true);
      let finalCoverUrl = "";
      if (coverFile) { finalCoverUrl = await uploadFile(coverFile, "covers", (p) => setCoverProgress(p)); setCoverDone(true); }

      await addSong({
        title: form.title.trim(), artist: form.artist.trim(),
        audioUrl: finalAudioUrl, coverUrl: finalCoverUrl,
        duration: form.duration.trim(), lyrics: form.lyrics.trim(),
        uploadedBy: user.uid, uploaderRole: role,
      });
      setStatus({ type: "success", message: '"' + form.title + '" is now live in the library!' });
      reset();
    } catch (err) {
      setStatus({ type: "error", message: err.message.includes("not configured") ? "Cloudinary is not set up. Add VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET to .env" : "Upload failed: " + err.message });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", position: "relative", zIndex: 1 }}>
      <Navbar />

      <div className="admin-page" style={{ maxWidth: 760 }}>
        <div className="admin-header">
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
            <h1 className="gradient-text" style={{ margin: 0 }}>Upload Song</h1>
            <RoleBadge role={role} size="lg" />
          </div>
          <p>Share your music with the AURA community</p>
        </div>

        <div className="glass admin-form-card">
          {status && <div className={status.type === "success" ? "auth-success" : "auth-error"}>{status.message}</div>}

          <form onSubmit={handleSubmit}>
            <div className="admin-form-grid">
              <div className="form-group">
                <label htmlFor="title">Song Title *</label>
                <input id="title" name="title" type="text" placeholder="e.g. Midnight Drive"
                  value={form.title} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label htmlFor="artist">Artist *</label>
                <input id="artist" name="artist" type="text" placeholder="e.g. Your Artist Name"
                  value={form.artist} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label htmlFor="duration">Duration <span className="label-hint">— auto-detected</span></label>
                <input id="duration" name="duration" type="text" placeholder="e.g. 3:45"
                  value={form.duration} onChange={handleChange} />
              </div>
            </div>

            <div className="upload-grid">
              <div>
                <label style={{ marginBottom: 8 }}>Audio File * <span className="label-hint">MP3, WAV, OGG, M4A</span></label>
                <DropZone label="Drop audio file here" accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a"
                  file={audioFile} onFile={handleAudioFile} icon="🎵"
                  hint="or tap to browse — works on mobile"
                  dragActive={audioDragActive} {...makeDrag(setAudioDragActive, handleAudioFile)} />
                {uploading && audioFile && <UploadProgress label="Uploading audio…" progress={audioProgress} done={audioDone} />}
              </div>
              <div>
                <label style={{ marginBottom: 8 }}>Cover Image <span className="label-hint">JPG, PNG, WEBP</span></label>
                <DropZone label="Drop cover image here" accept="image/*"
                  file={coverFile} onFile={handleCoverFile} icon="🖼"
                  hint="or tap to browse"
                  dragActive={coverDragActive} {...makeDrag(setCoverDragActive, handleCoverFile)} />
                {coverPreview && <div className="cover-preview-wrap"><img src={coverPreview} alt="Preview" className="cover-preview-img" /></div>}
                {uploading && coverFile && <UploadProgress label="Uploading cover…" progress={coverProgress} done={coverDone} />}
              </div>
            </div>

            <div className="form-group" style={{ marginTop: 8 }}>
              <label htmlFor="lyrics">Lyrics</label>
              <textarea id="lyrics" name="lyrics" placeholder="Paste lyrics here…"
                value={form.lyrics} onChange={handleChange} style={{ minHeight: 130 }} />
            </div>

            <div className="admin-submit-row">
              <button type="submit" className="btn-primary" disabled={uploading}>
                {uploading ? <span className="btn-loading"><span className="btn-spinner" /> Uploading…</span> : "Publish Song"}
              </button>
              {!uploading && <button type="button" className="btn-ghost" onClick={reset}>Clear</button>}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
