// PaintBrawl — Main Page Component
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { connectPaintBrawl, disconnectPaintBrawl } from './paintbrawl/PaintBrawlSocket';
import GameCanvas from './paintbrawl/GameCanvas';
import './PaintBrawl.css';

export default function PaintBrawl() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState('menu'); // menu | lobby | playing | gameover
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [players, setPlayers] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const [gameState, setGameState] = useState(null);
  const [error, setError] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const socketRef = useRef(null);

  // Connect socket on mount
  useEffect(() => {
    const s = connectPaintBrawl();
    socketRef.current = s;
    setSocket(s);

    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));

    s.on('player-joined', ({ players }) => setPlayers(players));
    s.on('player-left', ({ players }) => setPlayers(players));

    s.on('game-started', () => setPhase('playing'));

    s.on('game-state', (state) => setGameState(state));

    s.on('game-over', ({ winner }) => {
      setPhase('gameover');
    });

    s.on('back-to-lobby', ({ players }) => {
      setPlayers(players);
      setPhase('lobby');
      setGameState(null);
    });

    return () => {
      disconnectPaintBrawl();
    };
  }, []);

  const handleCreateRoom = useCallback(() => {
    if (!playerName.trim()) { setError('Enter your name!'); return; }
    setError('');
    const s = socketRef.current;
    s.emit('create-room', { playerName: playerName.trim() }, (res) => {
      if (res.success) {
        setRoomCode(res.roomCode);
        setPlayers(res.players);
        setIsHost(true);
        setPhase('lobby');
      } else {
        setError(res.error);
      }
    });
  }, [playerName]);

  const handleJoinRoom = useCallback(() => {
    if (!playerName.trim()) { setError('Enter your name!'); return; }
    if (!joinCode.trim()) { setError('Enter room code!'); return; }
    setError('');
    const s = socketRef.current;
    s.emit('join-room', { roomCode: joinCode.trim(), playerName: playerName.trim() }, (res) => {
      if (res.success) {
        setRoomCode(res.roomCode);
        setPlayers(res.players);
        setIsHost(false);
        setPhase('lobby');
      } else {
        setError(res.error);
      }
    });
  }, [playerName, joinCode]);

  const handleStartGame = useCallback(() => {
    const s = socketRef.current;
    s.emit('start-game', { roomCode }, (res) => {
      if (!res.success) setError(res.error);
    });
  }, [roomCode]);

  const handlePlayAgain = useCallback(() => {
    const s = socketRef.current;
    s.emit('play-again', { roomCode });
  }, [roomCode]);

  const copyRoomCode = () => {
    navigator.clipboard?.writeText(roomCode);
  };

  // === RENDER ===

  if (phase === 'playing' || (phase === 'gameover' && gameState)) {
    return (
      <div className="pb-game-screen">
        <button
          className="doodle-btn pb-back-btn"
          onClick={() => navigate('/')}
        >
          ← BrawlArts
        </button>
        <div className="pb-canvas-wrap">
          <GameCanvas socket={socket} gameState={gameState} myId={socket?.id} />
        </div>
        {phase === 'gameover' && (
          <div className="pb-gameover-overlay">
            <div className="pb-gameover-box doodle-box pop-in">
              <h2 className="pb-gameover-title">🎉 Game Over!</h2>
              {gameState?.winner && (
                <>
                  <div className="pb-winner-blob" style={{ background: gameState.winner.color }} />
                  <p className="pb-winner-name">{gameState.winner.name} wins!</p>
                  <p className="pb-winner-reason">
                    {gameState.winner.reason === 'last_standing' ? 'Last one standing! 💪' : 'Most HP remaining! 🏆'}
                  </p>
                </>
              )}
              <div className="pb-gameover-btns">
                {isHost && (
                  <button className="doodle-btn primary" onClick={handlePlayAgain}>
                    🔄 Play Again
                  </button>
                )}
                <button className="doodle-btn" onClick={() => navigate('/')}>
                  🏠 Back to Hub
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="pb-page">
      <button
        className="doodle-btn pb-back-btn"
        onClick={() => navigate('/')}
      >
        ← BrawlArts
      </button>

      {/* Decorative bubbles */}
      <div className="deco-bubble" style={{ top: '12%', left: '5%', width: 18, height: 18, background: 'var(--pastel-green)', animationDelay: '0s' }} />
      <div className="deco-bubble" style={{ top: '30%', right: '7%', width: 14, height: 14, background: 'var(--pastel-blue)', animationDelay: '1s' }} />
      <div className="deco-bubble" style={{ bottom: '20%', left: '8%', width: 22, height: 22, background: 'var(--pastel-pink)', animationDelay: '2s' }} />
      <div className="deco-bubble" style={{ bottom: '15%', right: '5%', width: 16, height: 16, background: 'var(--pastel-yellow)', animationDelay: '1.5s' }} />

      {phase === 'menu' && (
        <div className="pb-menu doodle-box pop-in">
          <div className="pb-menu-icon">💥</div>
          <h1 className="pb-title">PaintBrawl</h1>
          <p className="pb-subtitle">Shoot. Squish. Survive.</p>
          <div className="pb-divider">~ ~ ~ ~</div>

          <div className="pb-form">
            <input
              className="doodle-input"
              placeholder="Your name..."
              maxLength={16}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateRoom()}
            />

            <button className="doodle-btn primary pb-create-btn" onClick={handleCreateRoom}>
              🎮 Create Room
            </button>

            <div className="pb-or">— or —</div>

            <div className="pb-join-row">
              <input
                className="doodle-input pb-code-input"
                placeholder="Room code..."
                maxLength={4}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()}
              />
              <button className="doodle-btn pb-join-btn" onClick={handleJoinRoom}>
                🚀 Join
              </button>
            </div>
          </div>

          {error && <p className="pb-error shake">{error}</p>}

          {!connected && (
            <p className="pb-connecting">Connecting to server...</p>
          )}

          <div className="pb-controls-hint">
            <p>🎯 <strong>WASD</strong> to move · <strong>Click</strong> to shoot</p>
          </div>
        </div>
      )}

      {phase === 'lobby' && (
        <div className="pb-lobby doodle-box pop-in">
          <h2 className="pb-lobby-title">🎨 PaintBrawl Lobby</h2>

          <div className="pb-room-code-box" onClick={copyRoomCode} title="Click to copy!">
            <span className="pb-room-label">Room Code</span>
            <span className="pb-room-code">{roomCode}</span>
            <span className="pb-copy-hint">tap to copy</span>
          </div>

          <div className="pb-players-list">
            <h3>Players ({players.length}/8)</h3>
            <div className="pb-players-grid">
              {players.map((p, i) => (
                <div key={p.id} className="pb-player-tag" style={{ borderColor: p.color }}>
                  <div className="pb-player-dot" style={{ background: p.color }} />
                  <span>{p.name}</span>
                  {i === 0 && <span className="pb-host-badge">👑</span>}
                </div>
              ))}
            </div>
          </div>

          {isHost ? (
            <button
              className="doodle-btn primary"
              onClick={handleStartGame}
              disabled={players.length < 2}
            >
              {players.length < 2 ? '⏳ Waiting for players...' : '🎮 Start Game!'}
            </button>
          ) : (
            <p className="pb-waiting">Waiting for host to start...</p>
          )}

          {error && <p className="pb-error shake">{error}</p>}
        </div>
      )}
    </div>
  );
}
