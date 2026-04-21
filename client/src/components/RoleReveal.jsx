import { useState, useEffect } from 'react';
import './RoleReveal.css';

function RoleReveal({ roleData, playerCount }) {
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  if (!roleData) {
    return (
      <div className="role-reveal-container">
        <div className="role-card artist">
          <div className="role-emoji">⏳</div>
          <div className="role-title">Assigning roles...</div>
        </div>
      </div>
    );
  }

  const { isLiar, word, hint, round, totalRounds } = roleData;

  return (
    <div className="role-reveal-container">
      <div className="role-round-info">
        Round {round} of {totalRounds} · {playerCount} players
      </div>

      <div className={`role-card ${isLiar ? 'liar' : 'artist'}`}>
        <div className="role-emoji">
          {isLiar ? '🎭' : '🎨'}
        </div>
        <div className="role-title">
          {isLiar ? "You're the LIAR!" : "You're an Artist!"}
        </div>

        {isLiar ? (
          <>
            <div className="role-hint">
              💡 {hint}
            </div>
            <div className="role-warning">
              🤫 Fake it! Don't get caught!
            </div>
          </>
        ) : (
          <>
            <div className="role-word">
              ✏️ {word}
            </div>
          </>
        )}
      </div>

      <div className="role-countdown">
        Drawing starts in <span className="countdown-num">{countdown > 0 ? countdown : '...'}</span>
      </div>
    </div>
  );
}

export default RoleReveal;
