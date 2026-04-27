import { useState } from 'react';
import './Lobby.css';

function Lobby({ roomCode, players, isHost, myId, onCreateRoom, onJoinRoom, onStartGame }) {
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const inRoom = !!roomCode;

  const handleCreateRoom = async () => {
    if (!name.trim()) {
      setError('Enter your name first! ✏️');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await onCreateRoom(name.trim());
      if (res.error) setError(res.error);
    } catch (e) {
      setError('Failed to create room');
    }
    setLoading(false);
  };

  const handleJoinRoom = async () => {
    if (!name.trim()) {
      setError('Enter your name first! ✏️');
      return;
    }
    if (joinCode.trim().length !== 4) {
      setError('Room code must be 4 characters! 🔤');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await onJoinRoom(joinCode.trim(), name.trim());
      if (res.error) setError(res.error);
    } catch (e) {
      setError('Failed to join room');
    }
    setLoading(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && joinCode.trim().length === 4) {
      handleJoinRoom();
    }
  };

  return (
    <div className="lobby-container">
      <h1 className="lobby-title">
        <span className="emoji">🎨</span> SusInk
      </h1>
      <p className="lobby-subtitle">draw. deceive. detect the liar!</p>

      {!inRoom ? (
        <div className="lobby-actions doodle-box">
          <input
            id="player-name-input"
            className="doodle-input lobby-name-input"
            type="text"
            placeholder="Your name..."
            maxLength={16}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateRoom()}
            disabled={loading}
          />

          <div className="lobby-buttons">
            <button
              id="create-room-btn"
              className="doodle-btn primary"
              onClick={handleCreateRoom}
              disabled={loading || !name.trim()}
            >
              🏠 Create Room
            </button>
          </div>

          <div className="lobby-or-divider">or join a room</div>

          <div className="lobby-join-section">
            <input
              id="join-code-input"
              className="doodle-input room-input"
              type="text"
              placeholder="CODE"
              maxLength={4}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              onKeyDown={handleKeyDown}
              disabled={loading}
            />
            <button
              id="join-room-btn"
              className="doodle-btn"
              onClick={handleJoinRoom}
              disabled={loading || !name.trim() || joinCode.length !== 4}
            >
              🚪 Join
            </button>
          </div>

          {error && <div className="lobby-error">{error}</div>}
        </div>
      ) : (
        <>
          <div className="lobby-player-list doodle-box">
            <h3>Players in Room</h3>
            <div className="player-grid">
              {players.map((p, i) => (
                <div
                  key={p.id}
                  className={`player-chip ${p.id === myId ? 'is-you' : ''} ${p.isHost ? 'is-host' : ''}`}
                  style={{ animationDelay: `${i * 0.1}s` }}
                >
                  <span className="avatar">{p.avatar}</span>
                  <span>{p.name}</span>
                  {p.isHost && <span>👑</span>}
                  {p.id === myId && <span style={{ fontSize: '0.75rem', color: 'var(--ink-gray)' }}>(you)</span>}
                </div>
              ))}
            </div>
            
            <div className="room-share-section">
              <div className="room-code-info">
                <div className="room-code-text">
                  <span className="room-code-label">Room Code:</span>
                  <span className="room-code-value">{roomCode}</span>
                </div>
                <button 
                  className="copy-code-btn"
                  onClick={() => navigator.clipboard?.writeText(roomCode)}
                  title="Copy room code"
                >
                  📋 Copy
                </button>
              </div>
              <button 
                className="invite-btn doodle-btn primary"
                onClick={() => {
                  const inviteLink = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
                  navigator.clipboard?.writeText(inviteLink);
                  alert('Invite link copied! Share it with friends to join directly.');
                }}
                title="Copy invite link"
              >
                📤 Copy Invite Link
              </button>
            </div>
          </div>

          {isHost ? (
            <div style={{ textAlign: 'center' }}>
              <button
                id="start-game-btn"
                className="doodle-btn primary"
                onClick={onStartGame}
                disabled={players.length < 3}
              >
                🎮 Start Game!
              </button>
              {players.length < 3 && (
                <p className="lobby-min-players mt-sm">
                  Need at least 3 players to start ({3 - players.length} more)
                </p>
              )}
            </div>
          ) : (
            <div className="lobby-waiting">
              Waiting for host to start <span className="dots">...</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Lobby;
