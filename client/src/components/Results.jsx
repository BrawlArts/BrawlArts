import { useState, useEffect, useMemo } from 'react';
import './Results.css';

const CONFETTI_COLORS = ['#ffb3ba', '#bae1ff', '#baffc9', '#ffffba', '#e8baff', '#ffcba4', '#ff9a9e'];

function Confetti() {
  const pieces = useMemo(() => {
    return Array.from({ length: 40 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      delay: Math.random() * 2,
      duration: 2 + Math.random() * 3,
      size: 6 + Math.random() * 10,
    }));
  }, []);

  return (
    <div className="confetti-container">
      {pieces.map(p => (
        <div
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            background: p.color,
            width: p.size,
            height: p.size * 0.6,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

function Results({ results, isHost, onNextRound, onPlayAgain, roleData }) {
  const [showConfetti, setShowConfetti] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setShowConfetti(false), 5000);
    return () => clearTimeout(t);
  }, []);

  if (!results) {
    return (
      <div className="results-phase">
        <p>Calculating results...</p>
      </div>
    );
  }

  const {
    liarId, liarName, liarCaught, isTie, word,
    voteCounts, voteBreakdown, scoreChanges,
    awards, isGameOver, scoreboard,
  } = results;

  const wasITheLiar = roleData?.isLiar;

  return (
    <div className="results-phase">
      {showConfetti && <Confetti />}

      {/* Liar Reveal */}
      <div className={`liar-reveal ${liarCaught ? 'caught' : 'escaped'}`}>
        <span className="liar-reveal-emoji">
          {liarCaught ? '🚨' : '🎭'}
        </span>
        <div className="liar-reveal-title">
          {liarCaught
            ? 'The Liar was CAUGHT!'
            : isTie
              ? "It's a TIE! The Liar escapes!"
              : 'The Liar ESCAPED!'
          }
        </div>
        <div className="liar-reveal-name">
          🎭 {liarName} was the Liar!
          {wasITheLiar && ' (that\'s YOU! 😱)'}
        </div>
        <div className="liar-reveal-word">
          The word was: <strong>"{word}"</strong>
        </div>
      </div>

      {/* Vote Breakdown */}
      <div className="vote-breakdown doodle-box-alt">
        <h3>🗳️ Vote Breakdown</h3>
        <div className="vote-list">
          {voteBreakdown.map((v, i) => (
            <div
              key={i}
              className={`vote-item ${v.suspectId === liarId ? 'correct-vote' : ''}`}
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <span>{v.voterName}</span>
              <span className="vote-arrow">→</span>
              <span>{v.suspectName}</span>
              {v.suspectId === liarId && <span>✅</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Awards */}
      {awards.length > 0 && (
        <div className="awards-section doodle-box">
          <h3>🏆 Awards</h3>
          <div className="awards-list">
            {awards.map((a, i) => (
              <div
                key={i}
                className="award-chip"
                style={{ animationDelay: `${i * 0.2}s` }}
              >
                {a.label} — <span className="award-player">{a.player}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scoreboard */}
      <div className="scoreboard doodle-box-alt">
        <h3>📊 Scoreboard</h3>
        <div className="score-list">
          {scoreboard.map((p, i) => {
            const change = scoreChanges[p.id] || 0;
            const rankEmoji = i === 0 ? '👑' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
            return (
              <div
                key={p.id}
                className="score-item"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <span className="score-rank">{rankEmoji}</span>
                <span className="score-name">{p.avatar} {p.name}</span>
                <span className={`score-change ${change > 0 ? 'positive' : 'zero'}`}>
                  {change > 0 ? `+${change}` : '—'}
                </span>
                <span className="score-total">{p.score}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Game Over Banner */}
      {isGameOver && (
        <div className="game-over-banner">
          <span className="trophy">🏆</span>
          Game Over! {scoreboard[0]?.name} wins!
        </div>
      )}

      {/* Action Buttons */}
      <div className="results-actions">
        {isHost && !isGameOver && (
          <button
            id="next-round-btn"
            className="doodle-btn primary"
            onClick={onNextRound}
          >
            ➡️ Next Round
          </button>
        )}
        {isHost && isGameOver && (
          <button
            id="play-again-btn"
            className="doodle-btn primary"
            onClick={onPlayAgain}
          >
            🔄 Play Again!
          </button>
        )}
        {!isHost && (
          <p className="text-muted">
            {isGameOver
              ? 'Waiting for host to start a new game...'
              : 'Waiting for host to start next round...'}
          </p>
        )}
      </div>
    </div>
  );
}

export default Results;
