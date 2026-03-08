// src/components/Player.jsx

import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { addToRecentlyPlayed } from "../firebase/userData";

export default function Player({ song, songs, onSongChange, isPlaying, setIsPlaying }) {
  const audioRef = useRef(null);
  const { user } = useAuth();
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const hasLoggedRef = useRef(null);

  // Load new song
  useEffect(() => {
    if (!audioRef.current || !song?.audioUrl) return;
    audioRef.current.src = song.audioUrl;
    audioRef.current.load();
    setCurrentTime(0);
    if (isPlaying) {
      audioRef.current.play().catch(() => {});
    }
  }, [song]);

  // Play/pause sync
  useEffect(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.play().catch(() => {});
    } else {
      audioRef.current.pause();
    }
  }, [isPlaying]);

  // Volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  // Recently played — log once per song
  useEffect(() => {
    if (isPlaying && user && song && hasLoggedRef.current !== song.id) {
      hasLoggedRef.current = song.id;
      addToRecentlyPlayed(user.uid, song.id);
    }
  }, [isPlaying, song, user]);

  const handleTimeUpdate = () => {
    setCurrentTime(audioRef.current?.currentTime || 0);
  };

  const handleLoadedMetadata = () => {
    setDuration(audioRef.current?.duration || 0);
  };

  const handleEnded = () => {
    handleNext();
  };

  const handlePlayPause = () => {
    setIsPlaying((prev) => !prev);
  };

  const handlePrev = () => {
    if (!songs.length) return;
    const idx = songs.findIndex((s) => s.id === song?.id);
    const prevIdx = (idx - 1 + songs.length) % songs.length;
    onSongChange(songs[prevIdx]);
  };

  const handleNext = () => {
    if (!songs.length) return;
    const idx = songs.findIndex((s) => s.id === song?.id);
    const nextIdx = (idx + 1) % songs.length;
    onSongChange(songs[nextIdx]);
  };

  const handleProgressClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    const newTime = ratio * duration;
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const handleVolumeClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setVolume(ratio);
    setIsMuted(false);
  };

  const formatTime = (t) => {
    if (!t || isNaN(t)) return "0:00";
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const progress = duration ? (currentTime / duration) * 100 : 0;

  return (
    <>
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
        preload="metadata"
      />

      <div className="player-bar">
        {/* Left: Song info */}
        <div className="player-song-info">
          {song?.coverUrl ? (
            <img
              src={song.coverUrl}
              alt={song.title}
              className={`player-cover player-cover-anim ${isPlaying ? "playing" : ""}`}
            />
          ) : (
            <div className="player-cover-placeholder">🎵</div>
          )}
          <div className="player-meta">
            <div className="player-title">{song?.title || "No track selected"}</div>
            <div className="player-artist">{song?.artist || "—"}</div>
          </div>
        </div>

        {/* Center: Controls + progress */}
        <div className="player-center">
          <div className="player-controls">
            <button className="btn-icon" onClick={handlePrev} title="Previous">⏮</button>
            <button className="btn-play" onClick={handlePlayPause} title={isPlaying ? "Pause" : "Play"}>
              {isPlaying ? "⏸" : "▶"}
            </button>
            <button className="btn-icon" onClick={handleNext} title="Next">⏭</button>
          </div>

          <div className="player-progress">
            <span className="progress-time">{formatTime(currentTime)}</span>
            <div
              className="progress-bar-wrapper"
              onClick={handleProgressClick}
              role="slider"
              aria-valuenow={progress}
            >
              <div className="progress-fill" style={{ width: `${progress}%` }}>
                <div className="progress-thumb" />
              </div>
            </div>
            <span className="progress-time" style={{ textAlign: "right" }}>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: Volume */}
        <div className="player-right">
          <div className="volume-wrapper">
            <button
              className="btn-icon"
              onClick={() => setIsMuted((m) => !m)}
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted || volume === 0 ? "🔇" : volume < 0.5 ? "🔉" : "🔊"}
            </button>
            <div
              className="volume-bar"
              onClick={handleVolumeClick}
              title="Volume"
            >
              <div
                className="volume-fill"
                style={{ width: `${isMuted ? 0 : volume * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
