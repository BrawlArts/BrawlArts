import { useState } from 'react';
import socket from '../socket';
import './Lobby.css';

function Lobby({ roomCode, player, players, isHost, onRoomCreated, onRoomJoined, onStartGame }) {
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const inRoom = !!roomCode;

  const handleCreateRoom = () => {
    if (!name.trim()) {
      setError('Enter your name first! ✏️');
      return;
    }
    setLoading(true);
    setError('');
    socket.emit('create-room', { playerName: name.trim() }, (res) => {
      setLoading(false);
      if (res.success) {
        onRoomCreated(res);
      } else {
        setError(res.error || 'Failed to create room');
      }
    });
  };

  const handleJoinRoom = () => {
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
    socket.emit('join-room', { roomCode: joinCode.trim(), playerName: name.trim() }, (res) => {
      setLoading(false);
      if (res.success) {
        onRoomJoined(res);
      } else {
        setError(res.error || 'Failed to join room');
      }
    });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      if (joinCode.trim().length === 4) {
        handleJoinRoom();
      }
    }
  };

  return (
    <div className="lobby-container">
      {/* Title */}
      <h1 className="lobby-title">
        <span className="emoji">🎨</span> Lie Artist
      </h1>
      <p className="lobby-subtitle">draw. deceive. detect the liar!</p>

      {!inRoom ? (
        /* Pre-Room: Name + Create/Join */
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
        /* In-Room: Player List + Start */
        <>
          <div className="lobby-player-list doodle-box">
            <h3>Players in Room</h3>
            <div className="player-grid">
              {players.map((p, i) => (
                <div
                  key={p.id}
                  className={`player-chip ${p.id === socket.id ? 'is-you' : ''} ${i === 0 ? 'is-host' : ''}`}
                  style={{ animationDelay: `${i * 0.1}s` }}
                >
                  <span className="avatar">{p.avatar}</span>
                  <span>{p.name}</span>
                  {i === 0 && <span>👑</span>}
                  {p.id === socket.id && <span style={{ fontSize: '0.75rem', color: 'var(--ink-gray)' }}>(you)</span>}
                </div>
              ))}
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
