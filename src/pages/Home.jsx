// src/pages/Home.jsx

import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { fetchSongs } from "../firebase/songs";
import Navbar from "../components/Navbar";
import Player from "../components/Player";
import SongList from "../components/SongList";
import LyricsPanel from "../components/LyricsPanel";
import ClockCard from "../components/ClockCard";

export default function Home() {
  const { user, userData } = useAuth();
  const [songs, setSongs] = useState([]);
  const [currentSong, setCurrentSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSongs()
      .then((data) => {
        setSongs(data);
        if (data.length > 0) setCurrentSong(data[0]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSelectSong = (song) => {
    if (currentSong?.id === song.id) {
      setIsPlaying((p) => !p);
    } else {
      setCurrentSong(song);
      setIsPlaying(true);
    }
  };

  const filteredSongs = songs.filter((s) => {
    const q = searchQuery.toLowerCase();
    return (
      s.title?.toLowerCase().includes(q) ||
      s.artist?.toLowerCase().includes(q)
    );
  });

  const favoriteSongs = songs.filter((s) =>
    (userData?.favorites || []).includes(s.id)
  );

  const recentIds = userData?.recentlyPlayed || [];
  const recentSongs = recentIds
    .map((id) => songs.find((s) => s.id === id))
    .filter(Boolean)
    .slice(0, 5);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Loading your music…</span>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <Navbar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />

      <div className="main-content">
        <div className="home-grid">
          {/* Left column */}
          <div className="home-left">
            <div className="top-row">
              <ClockCard />

              {/* Now Playing mini */}
              <div className="glass now-playing-card glass-hover">
                {currentSong?.coverUrl ? (
                  <img src={currentSong.coverUrl} alt={currentSong.title} className="np-cover" />
                ) : (
                  <div className="np-cover-placeholder">🎵</div>
                )}
                <div className="np-info">
                  <div className="np-title">{currentSong?.title || "No song selected"}</div>
                  <div className="np-artist">{currentSong?.artist || "—"}</div>
                </div>
                <div className="equalizer">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className={`eq-bar ${isPlaying ? "" : "paused"}`} />
                  ))}
                </div>
              </div>
            </div>

            <SongList
              songs={songs}
              filteredSongs={filteredSongs}
              currentSong={currentSong}
              onSelect={handleSelectSong}
            />
          </div>

          {/* Right column */}
          <div className="home-right">
            <LyricsPanel song={currentSong} />

            {/* Favorites */}
            <div className="glass" style={{ padding: "16px 14px", flexShrink: 0 }}>
              <div className="section-header" style={{ padding: "0 4px", marginBottom: 10 }}>
                <span className="section-title">
                  <span style={{ color: "var(--neon-pink)", marginRight: 6 }}>♥</span>
                  Favorites
                </span>
                <span className="section-count">{favoriteSongs.length}</span>
              </div>
              <div className="mini-list">
                {favoriteSongs.length === 0 && (
                  <div className="empty-state">Heart songs to save them here</div>
                )}
                {favoriteSongs.map((song) => (
                  <div
                    key={song.id}
                    className="mini-item"
                    onClick={() => handleSelectSong(song)}
                  >
                    {song.coverUrl ? (
                      <img src={song.coverUrl} alt={song.title} className="mini-cover" />
                    ) : (
                      <div className="mini-cover-placeholder">🎵</div>
                    )}
                    <div className="mini-info">
                      <div className="mini-title">{song.title}</div>
                      <div className="mini-artist">{song.artist}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recently Played */}
            <div className="glass" style={{ padding: "16px 14px", flexShrink: 0 }}>
              <div className="section-header" style={{ padding: "0 4px", marginBottom: 10 }}>
                <span className="section-title">
                  <span style={{ color: "var(--neon-cyan)", marginRight: 6 }}>◷</span>
                  Recently Played
                </span>
                <span className="section-count">{recentSongs.length}</span>
              </div>
              <div className="mini-list">
                {recentSongs.length === 0 && (
                  <div className="empty-state">Play songs to see your history</div>
                )}
                {recentSongs.map((song) => (
                  <div
                    key={song.id}
                    className="mini-item"
                    onClick={() => handleSelectSong(song)}
                  >
                    {song.coverUrl ? (
                      <img src={song.coverUrl} alt={song.title} className="mini-cover" />
                    ) : (
                      <div className="mini-cover-placeholder">🎵</div>
                    )}
                    <div className="mini-info">
                      <div className="mini-title">{song.title}</div>
                      <div className="mini-artist">{song.artist}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Player
        song={currentSong}
        songs={songs}
        onSongChange={(song) => { setCurrentSong(song); setIsPlaying(true); }}
        isPlaying={isPlaying}
        setIsPlaying={setIsPlaying}
      />
    </div>
  );
}
