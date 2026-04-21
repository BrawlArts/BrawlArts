import { useState, useEffect } from 'react';
import './RevealPhase.css';

function RevealPhase({ drawings, onRevealDone, isHost }) {
  const [visibleCount, setVisibleCount] = useState(0);
  const [allRevealed, setAllRevealed] = useState(false);

  // Staggered reveal
  useEffect(() => {
    if (visibleCount >= drawings.length) {
      setAllRevealed(true);
      return;
    }
    const t = setTimeout(() => {
      setVisibleCount(c => c + 1);
    }, 1500);
    return () => clearTimeout(t);
  }, [visibleCount, drawings.length]);

  return (
    <div className="reveal-phase">
      <h2 className="reveal-title">🖼️ The Gallery</h2>
      <p className="reveal-subtitle">Someone here is a liar... but who?</p>

      <div className="reveal-gallery">
        {drawings.slice(0, visibleCount).map((d, i) => (
          <div
            key={d.playerId}
            className="reveal-card"
            style={{ animationDelay: `${i * 0.2}s` }}
          >
            <div className="reveal-card-header">
              Drawing #{i + 1}
            </div>
            <img src={d.drawing} alt={`Drawing ${i + 1}`} />
            <div className="reveal-card-footer">
              {d.avatar} {d.playerName}
            </div>
          </div>
        ))}
      </div>

      {allRevealed && isHost && (
        <div className="reveal-proceed">
          <button
            id="proceed-to-vote-btn"
            className="doodle-btn primary"
            onClick={onRevealDone}
          >
            🗳️ Time to Vote!
          </button>
        </div>
      )}

      {allRevealed && !isHost && (
        <p className="text-muted" style={{ textAlign: 'center' }}>
          Waiting for host to start voting...
        </p>
      )}

      {!allRevealed && (
        <p className="text-muted" style={{ textAlign: 'center', animation: 'wiggle 1.5s ease-in-out infinite' }}>
          Revealing artworks... 🎭
        </p>
      )}
    </div>
  );
}

export default RevealPhase;
