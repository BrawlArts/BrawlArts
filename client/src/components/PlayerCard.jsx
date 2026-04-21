import { useMemo } from 'react';
import './PlayerCard.css';

function PlayerCard({ player, showStats }) {
  // Generate random but deterministic fun stats from player name
  const stats = useMemo(() => {
    if (!showStats) return null;
    const hash = player.name.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    return [
      { label: 'Suspicion', value: (hash * 13) % 100, color: 'var(--pastel-pink)' },
      { label: 'Trust', value: (hash * 7) % 100, color: 'var(--pastel-blue)' },
      { label: 'Art Skill', value: (hash * 11) % 100, color: 'var(--pastel-green)' },
    ];
  }, [player.name, showStats]);

  return (
    <div className="player-card">
      <span className="card-avatar">{player.avatar}</span>
      <span className="card-name">{player.name}</span>
      <span className="card-score">{player.score} pts</span>

      {stats && (
        <div className="player-stats">
          {stats.map(s => (
            <div key={s.label} className="stat-bar">
              <span className="stat-bar-label">{s.label}</span>
              <div className="stat-bar-track">
                <div
                  className="stat-bar-fill"
                  style={{ width: `${s.value}%`, background: s.color }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PlayerCard;
