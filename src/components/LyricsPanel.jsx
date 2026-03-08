// src/components/LyricsPanel.jsx

export default function LyricsPanel({ song }) {
  if (!song) {
    return (
      <div className="glass lyrics-panel">
        <div className="lyrics-header">
          <div className="section-title">Lyrics</div>
        </div>
        <div className="lyrics-body">
          <div className="lyrics-empty">
            <div className="lyrics-empty-icon">🎤</div>
            <span>Select a song to view lyrics</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="glass lyrics-panel">
      <div className="lyrics-header">
        <div className="lyrics-song-name">{song.title}</div>
        <div className="lyrics-song-artist">{song.artist}</div>
      </div>
      <div className="lyrics-body">
        {song.lyrics ? (
          <p className="lyrics-text">{song.lyrics}</p>
        ) : (
          <div className="lyrics-empty">
            <div className="lyrics-empty-icon">📄</div>
            <span>No lyrics available for this track</span>
          </div>
        )}
      </div>
    </div>
  );
}
