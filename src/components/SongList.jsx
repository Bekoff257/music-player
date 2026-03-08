// src/components/SongList.jsx

import { useAuth } from "../context/AuthContext";
import { toggleFavorite } from "../firebase/userData";
import { getBadge } from "../firebase/roles";

export default function SongList({ songs, currentSong, onSelect, filteredSongs }) {
  const { user, userData, refreshUserData } = useAuth();
  const favorites = userData?.favorites || [];
  const displaySongs = filteredSongs || songs;

  const handleFavorite = async (e, songId) => {
    e.stopPropagation();
    if (!user) return;
    const isFav = favorites.includes(songId);
    await toggleFavorite(user.uid, songId, isFav);
    await refreshUserData();
  };

  return (
    <div className="song-list-container glass" style={{ padding: "16px 14px" }}>
      <div className="section-header" style={{ padding: "0 6px" }}>
        <span className="section-title">All Tracks</span>
        <span className="section-count">{displaySongs.length} songs</span>
      </div>

      <div className="song-list">
        {displaySongs.length === 0 && (
          <div className="empty-state">No songs found 🎵</div>
        )}

        {displaySongs.map((song, index) => {
          const isActive = currentSong?.id === song.id;
          const isFav    = favorites.includes(song.id);
          // Show a small badge if the song was uploaded by an author/admin
          const uploaderBadge = song.uploaderRole ? getBadge(song.uploaderRole) : null;

          return (
            <div
              key={song.id}
              className={"song-item" + (isActive ? " active" : "")}
              onClick={() => onSelect(song)}
            >
              <span className="song-index">{isActive ? "▶" : index + 1}</span>

              {song.coverUrl ? (
                <img src={song.coverUrl} alt={song.title} className="song-cover" />
              ) : (
                <div className="song-cover-placeholder">🎵</div>
              )}

              <div className="song-info">
                <div className="song-title">
                  {song.title}
                  {uploaderBadge && (
                    <span
                      className="song-uploader-badge"
                      style={{ color: uploaderBadge.color, borderColor: uploaderBadge.border, background: uploaderBadge.bg }}
                      title={"Uploaded by " + uploaderBadge.label}
                    >
                      {uploaderBadge.icon}
                    </span>
                  )}
                </div>
                <div className="song-artist">{song.artist}</div>
              </div>

              <span className="song-duration">{song.duration || "--:--"}</span>

              <button
                className={"song-fav-btn" + (isFav ? " active" : "")}
                onClick={(e) => handleFavorite(e, song.id)}
                title={isFav ? "Remove from favorites" : "Add to favorites"}
              >
                {isFav ? "♥" : "♡"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
