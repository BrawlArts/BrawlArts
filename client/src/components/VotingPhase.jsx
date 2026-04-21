import Timer from './Timer';
import './VotingPhase.css';

function VotingPhase({ drawings, timer, onVote, hasVoted, votedCount, totalPlayers, myId }) {
  return (
    <div className="voting-phase">
      <div className="voting-header">
        <h2 className="voting-title">🗳️ Who's the Liar?</h2>
        <Timer remaining={timer} total={30} label="voting" />
      </div>

      <div className="voting-progress">
        {votedCount}/{totalPlayers} votes cast
      </div>

      {hasVoted ? (
        <div className="voting-done-message doodle-box">
          <span className="big-emoji">🕵️</span>
          <p className="text-lg">Vote cast! Waiting for others...</p>
          <p className="text-muted">Who do you think the liar is? 👀</p>
        </div>
      ) : null}

      <div className="voting-grid">
        {drawings.map((d, i) => {
          const isYou = d.playerId === myId;
          return (
            <div
              key={d.playerId}
              className={`voting-card ${isYou ? 'is-you' : ''} ${hasVoted ? 'voted' : ''}`}
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <img src={d.drawing} alt={`${d.playerName}'s drawing`} />
              <div className="voting-card-info">
                <span className="voting-card-name">
                  {d.avatar} {d.playerName}
                  {isYou && ' (you)'}
                </span>
                {!isYou && !hasVoted && (
                  <button
                    className="vote-btn"
                    onClick={() => onVote(d.playerId)}
                  >
                    🫵 Vote Liar!
                  </button>
                )}
                {isYou && (
                  <span style={{ fontSize: '0.8rem', color: 'var(--ink-gray)' }}>
                    can't vote for yourself
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default VotingPhase;
