import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router';
import Ably from 'ably';
import { generateClientId, generateRoomCode } from './ably';
import { GameManager } from './gameLogic';
import Lobby from './components/Lobby';
import RoleReveal from './components/RoleReveal';
import DrawingPhase from './components/DrawingPhase';
import RevealPhase from './components/RevealPhase';
import VotingPhase from './components/VotingPhase';
import Results from './components/Results';
import './App.css';

function App() {
  const navigate = useNavigate();
  // Identity — stable across renders
  const [clientId] = useState(() => generateClientId());
  const ablyRef = useRef(null);
  const channelRef = useRef(null);
  const gameRef = useRef(null); // GameManager (host only)
  const timerRef = useRef(null);

  // Connection
  const [connected, setConnected] = useState(false);

  // Game state
  const [phase, setPhase] = useState('lobby');
  const [roomCode, setRoomCode] = useState(null);
  const [players, setPlayers] = useState([]);
  const [isHost, setIsHost] = useState(false);

  // Phase-specific
  const [roleData, setRoleData] = useState(null);
  const [timer, setTimer] = useState(0);
  const [drawings, setDrawings] = useState([]);
  const [submittedCount, setSubmittedCount] = useState(0);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const [votedCount, setVotedCount] = useState(0);
  const [results, setResults] = useState(null);

  // Modal state
  const [showNameModal, setShowNameModal] = useState(false);
  const [pendingRoomCode, setPendingRoomCode] = useState('');

  // Refs for latest state in callbacks
  const phaseRef = useRef(phase);
  const drawingsRef = useRef(drawings);
  const isHostRef = useRef(isHost);
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { drawingsRef.current = drawings; }, [drawings]);
  useEffect(() => { isHostRef.current = isHost; }, [isHost]);

  // Initialize Ably connection
  useEffect(() => {
    const ably = new Ably.Realtime({
      key: import.meta.env.VITE_ABLY_API_KEY,
      clientId: clientId,
    });
    ably.connection.on('connected', () => setConnected(true));
    ably.connection.on('disconnected', () => setConnected(false));
    ably.connection.on('suspended', () => setConnected(false));
    ablyRef.current = ably;

    return () => {
      ably.close();
    };
  }, [clientId]);

  // Clear timer helper
  const clearGameTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Start a countdown timer (host broadcasts ticks)
  const startGameTimer = useCallback((duration, onEnd) => {
    clearGameTimer();
    let remaining = duration;
    setTimer(remaining);

    const channel = channelRef.current;
    timerRef.current = setInterval(() => {
      remaining--;
      setTimer(remaining);
      channel?.publish('timer-tick', { remaining });
      if (remaining <= 0) {
        clearGameTimer();
        onEnd();
      }
    }, 1000);
  }, [clearGameTimer]);

  // Subscribe to channel messages
  const setupChannel = useCallback((channel) => {
    // Phase changes
    channel.subscribe('phase-change', (msg) => {
      const { phase: newPhase } = msg.data;
      setPhase(newPhase);
      if (newPhase === 'drawing') {
        setHasSubmitted(false);
        setSubmittedCount(0);
        setDrawings([]);
      }
      if (newPhase === 'voting') {
        setHasVoted(false);
        setVotedCount(0);
      }
      if (newPhase === 'lobby') {
        setRoleData(null);
        setDrawings([]);
        setResults(null);
        setTimer(0);
      }
    });

    // Roles — each client reads their own
    channel.subscribe('roles', (msg) => {
      const { roles, round, totalRounds } = msg.data;
      const myRole = roles.find(r => r.playerId === clientId);
      if (myRole) {
        setRoleData({
          isLiar: myRole.isLiar,
          word: myRole.word,
          hint: myRole.hint,
          round,
          totalRounds,
        });
      }
    });

    // Timer ticks (non-host receives these)
    channel.subscribe('timer-tick', (msg) => {
      if (!isHostRef.current) {
        setTimer(msg.data.remaining);
      }
    });

    // Drawing submissions
    channel.subscribe('submit-drawing', (msg) => {
      const { playerId, playerName, avatar, imageData } = msg.data;
      setDrawings(prev => {
        if (prev.find(d => d.playerId === playerId)) return prev;
        return [...prev, { playerId, playerName, avatar, drawing: imageData }];
      });
      setSubmittedCount(prev => prev + 1);
    });

    // Drawing time up
    channel.subscribe('drawing-time-up', () => {
      setTimer(0);
    });

    // Vote recorded
    channel.subscribe('vote-recorded', (msg) => {
      setVotedCount(msg.data.votedCount);
    });

    // Round results
    channel.subscribe('round-results', (msg) => {
      setResults(msg.data);
    });

    // Game reset
    channel.subscribe('game-reset', () => {
      setRoleData(null);
      setDrawings([]);
      setResults(null);
      setHasSubmitted(false);
      setHasVoted(false);
      setTimer(0);
    });

    // Presence — update player list
    const updatePresence = async () => {
      try {
        const members = await channel.presence.get();
        const playerList = members.map(m => ({
          id: m.clientId,
          name: m.data?.name || 'Unknown',
          avatar: m.data?.avatar || '🐱',
          score: m.data?.score || 0,
          isHost: m.data?.isHost || false,
        }));
        // Sort: host first
        playerList.sort((a, b) => (b.isHost ? 1 : 0) - (a.isHost ? 1 : 0));
        setPlayers(playerList);
      } catch (e) {
        console.error('Presence error:', e);
      }
    };

    channel.presence.subscribe('enter', updatePresence);
    channel.presence.subscribe('leave', (member) => {
      updatePresence();
      // If host: update game manager
      if (isHostRef.current && gameRef.current) {
        gameRef.current.removePlayer(member.clientId);
      }
    });
    channel.presence.subscribe('update', updatePresence);
  }, [clientId, clearGameTimer]);

  // === HANDLERS ===

  // Create Room
  const handleCreateRoom = useCallback(async (name) => {
    const ably = ablyRef.current;
    if (!ably) return { error: 'Not connected to Ably' };

    const code = generateRoomCode();
    const channel = ably.channels.get(`lie-artist:${code}`);
    channelRef.current = channel;

    setupChannel(channel);

    // Initialize game manager (host)
    const gm = new GameManager();
    gameRef.current = gm;
    const avatar = gm.addPlayer(clientId, name, true);

    await channel.presence.enter({ name, avatar, isHost: true, score: 0 });

    setRoomCode(code);
    setIsHost(true);
    setPlayers([{ id: clientId, name, avatar, score: 0, isHost: true }]);

    return { success: true, roomCode: code };
  }, [clientId, setupChannel]);

  // Join Room
  const handleJoinRoom = useCallback(async (code, name) => {
    const ably = ablyRef.current;
    if (!ably) return { error: 'Not connected to Ably' };

    const upperCode = code.toUpperCase();
    const channel = ably.channels.get(`lie-artist:${upperCode}`);
    channelRef.current = channel;

    setupChannel(channel);

    // Check if anyone is in the room
    try {
      const members = await channel.presence.get();
      if (members.length === 0) {
        return { error: 'Room not found!' };
      }
      const nameTaken = members.some(m =>
        m.data?.name?.toLowerCase() === name.toLowerCase()
      );
      if (nameTaken) return { error: 'Name already taken!' };
      if (members.length >= 10) return { error: 'Room is full! (max 10)' };
    } catch (e) {
      return { error: 'Could not check room' };
    }

    const avatarIdx = (await channel.presence.get()).length;
    const AVATARS = ['🐱', '🐶', '🐸', '🐵', '🐷', '🐰', '🦊', '🐻', '🐼', '🐨', '🦄', '🐙'];
    const avatar = AVATARS[avatarIdx % AVATARS.length];

    await channel.presence.enter({ name, avatar, isHost: false, score: 0 });

    setRoomCode(upperCode);
    setIsHost(false);

    return { success: true, roomCode: upperCode };
  }, [setupChannel]);

  // Handle direct invite links
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const roomParam = urlParams.get('room');
    
    if (roomParam && connected && !roomCode && phase === 'lobby') {
      // Show custom modal for name input
      setPendingRoomCode(roomParam);
      setShowNameModal(true);
    }
  }, [connected, roomCode, phase]);

  // Start Game (host only)
  const handleStartGame = useCallback(() => {
    const gm = gameRef.current;
    const channel = channelRef.current;
    if (!gm || !channel) return;

    // Sync player list from presence into game manager
    players.forEach(p => {
      if (!gm.getPlayer(p.id)) {
        gm.addPlayer(p.id, p.name, p.isHost);
      }
    });

    const result = gm.startGame();
    if (result.error) {
      alert(result.error);
      return;
    }

    // Publish roles (all players read their own)
    channel.publish('roles', {
      roles: result.roles,
      round: result.round,
      totalRounds: result.totalRounds,
    });
    channel.publish('phase-change', { phase: 'roleReveal' });

    // Auto-advance to drawing after 6s
    setTimeout(() => {
      channel.publish('phase-change', { phase: 'drawing' });

      // Start 60s drawing timer
      startGameTimer(60, () => {
        channel.publish('drawing-time-up', {});
        setTimeout(() => {
          channel.publish('phase-change', { phase: 'reveal' });
        }, 2000);
      });
    }, 6000);
  }, [players, startGameTimer]);

  // Submit Drawing
  const handleSubmitDrawing = useCallback((imageData) => {
    if (hasSubmitted) return;
    setHasSubmitted(true);

    const channel = channelRef.current;
    const me = players.find(p => p.id === clientId);
    channel?.publish('submit-drawing', {
      playerId: clientId,
      playerName: me?.name || 'Unknown',
      avatar: me?.avatar || '🐱',
      imageData,
    });

    // Host checks if all done
    if (isHost && gameRef.current) {
      const allDone = gameRef.current.recordDrawing(clientId);
      if (allDone) {
        clearGameTimer();
        setTimeout(() => {
          channel?.publish('phase-change', { phase: 'reveal' });
        }, 1000);
      }
    }
  }, [hasSubmitted, players, clientId, isHost, clearGameTimer]);

  // Track other players' drawings (host side)
  useEffect(() => {
    if (!isHost || !gameRef.current || phase !== 'drawing') return;

    drawings.forEach(d => {
      const allDone = gameRef.current.recordDrawing(d.playerId);
      if (allDone) {
        clearGameTimer();
        setTimeout(() => {
          channelRef.current?.publish('phase-change', { phase: 'reveal' });
        }, 1000);
      }
    });
  }, [drawings, isHost, phase, clearGameTimer]);

  // Reveal Done — host starts voting
  const handleRevealDone = useCallback(() => {
    const channel = channelRef.current;
    channel?.publish('phase-change', { phase: 'voting' });

    if (isHost) {
      startGameTimer(30, () => {
        // Force tally
        const gm = gameRef.current;
        if (gm) {
          const results = gm.tallyVotes();
          channel?.publish('round-results', results);
          channel?.publish('phase-change', { phase: 'results' });
        }
      });
    }
  }, [isHost, startGameTimer]);

  // Submit Vote
  const handleVote = useCallback((suspectId) => {
    if (hasVoted) return;
    setHasVoted(true);

    const channel = channelRef.current;

    // Publish vote
    channel?.publish('vote-submitted', { voterId: clientId, suspectId });

    // Host processes vote
    if (isHost && gameRef.current) {
      const result = gameRef.current.submitVote(clientId, suspectId);
      channel?.publish('vote-recorded', {
        votedCount: Object.keys(gameRef.current.votes).length,
      });
      if (result.allVoted) {
        clearGameTimer();
        setTimeout(() => {
          const results = gameRef.current.tallyVotes();
          channel?.publish('round-results', results);
          channel?.publish('phase-change', { phase: 'results' });
        }, 1000);
      }
    }
  }, [hasVoted, clientId, isHost, clearGameTimer]);

  // Non-host votes — host needs to listen
  useEffect(() => {
    const channel = channelRef.current;
    if (!channel || !isHost) return;

    const handler = (msg) => {
      const { voterId, suspectId } = msg.data;
      if (voterId === clientId) return; // Already processed
      const gm = gameRef.current;
      if (!gm) return;
      const result = gm.submitVote(voterId, suspectId);
      channel.publish('vote-recorded', {
        votedCount: Object.keys(gm.votes).length,
      });
      if (result.allVoted) {
        clearGameTimer();
        setTimeout(() => {
          const results = gm.tallyVotes();
          channel.publish('round-results', results);
          channel.publish('phase-change', { phase: 'results' });
        }, 1000);
      }
    };

    channel.subscribe('vote-submitted', handler);
    return () => channel.unsubscribe('vote-submitted', handler);
  }, [isHost, clientId, clearGameTimer]);

  // Next Round (host)
  const handleNextRound = useCallback(() => {
    const gm = gameRef.current;
    const channel = channelRef.current;
    if (!gm || !channel) return;

    const result = gm.assignRoles();
    channel.publish('roles', {
      roles: result.roles,
      round: result.round,
      totalRounds: result.totalRounds,
    });
    channel.publish('phase-change', { phase: 'roleReveal' });

    setTimeout(() => {
      channel.publish('phase-change', { phase: 'drawing' });
      startGameTimer(60, () => {
        channel.publish('drawing-time-up', {});
        setTimeout(() => {
          channel.publish('phase-change', { phase: 'reveal' });
        }, 2000);
      });
    }, 6000);
  }, [startGameTimer]);

  // Play Again (host)
  const handlePlayAgain = useCallback(() => {
    const gm = gameRef.current;
    const channel = channelRef.current;
    if (!gm || !channel) return;

    gm.resetGame();
    clearGameTimer();
    channel.publish('game-reset', {});
    channel.publish('phase-change', { phase: 'lobby' });
  }, [clearGameTimer]);

  const copyRoomCode = () => {
    if (roomCode) navigator.clipboard?.writeText(roomCode);
  };

  const handleNameSubmit = async (name) => {
    if (name && name.trim()) {
      await handleJoinRoom(pendingRoomCode, name.trim());
      setShowNameModal(false);
      setPendingRoomCode('');
    }
  };

  // === RENDER ===
  const renderPhase = () => {
    switch (phase) {
      case 'lobby':
        return (
          <Lobby
            roomCode={roomCode}
            players={players}
            isHost={isHost}
            myId={clientId}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onStartGame={handleStartGame}
          />
        );
      case 'roleReveal':
        return <RoleReveal roleData={roleData} playerCount={players.length} />;
      case 'drawing':
        return (
          <DrawingPhase
            roleData={roleData}
            timer={timer}
            onSubmit={handleSubmitDrawing}
            hasSubmitted={hasSubmitted}
            submittedCount={submittedCount}
            totalPlayers={players.length}
          />
        );
      case 'reveal':
        return (
          <RevealPhase
            drawings={drawings}
            onRevealDone={handleRevealDone}
            isHost={isHost}
          />
        );
      case 'voting':
        return (
          <VotingPhase
            drawings={drawings}
            timer={timer}
            onVote={handleVote}
            hasVoted={hasVoted}
            votedCount={votedCount}
            totalPlayers={players.length}
            myId={clientId}
          />
        );
      case 'results':
        return (
          <Results
            results={results}
            isHost={isHost}
            onNextRound={handleNextRound}
            onPlayAgain={handlePlayAgain}
            roleData={roleData}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="app-container">
      {/* Back to Hub */}
      <button
        className="doodle-btn back-to-hub-btn"
        onClick={() => navigate('/')}
        style={{
          position: 'fixed',
          top: 12,
          left: 12,
          zIndex: 150,
          fontSize: '0.9rem',
          padding: '8px 16px',
          background: 'var(--pastel-yellow)',
        }}
      >
        ← BrawlArts
      </button>

      {/* Fake Browser Bar */}
      <div className="fake-browser-bar">
        <div className="browser-dots">
          <div className="browser-dot red" />
          <div className="browser-dot yellow" />
          <div className="browser-dot green" />
        </div>
        <div className="browser-url-bar">
          <span className="lock-icon">🔒</span>
          <span>brawlarts.com/play</span>
        </div>
        {roomCode && (
          <div className="room-code-display" onClick={copyRoomCode} title="Click to copy!">
            🏠 {roomCode}
            <span className="copy-hint">tap to copy</span>
          </div>
        )}
      </div>

      <div className="main-content">
        {renderPhase()}
      </div>

      {!connected && (
        <div className="connection-status disconnected">
          ❌ Disconnected — reconnecting...
        </div>
      )}

      {/* Custom Name Input Modal */}
      {showNameModal && (
        <div className="modal-overlay">
          <div className="modal-content doodle-box">
            <h2>🎮 Join Room {pendingRoomCode}</h2>
            <p>Enter your name to join the game:</p>
            <input
              type="text"
              placeholder="Your name..."
              maxLength={16}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleNameSubmit(e.target.value);
                }
              }}
              autoFocus
            />
            <div className="modal-buttons">
              <button
                className="doodle-btn primary"
                onClick={(e) => {
                  const input = e.target.parentElement.previousElementSibling;
                  handleNameSubmit(input.value);
                }}
              >
                🚀 Join
              </button>
              <button
                className="doodle-btn"
                onClick={() => {
                  setShowNameModal(false);
                  setPendingRoomCode('');
                }}
              >
                ❌ Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="deco-bubble" style={{ top: '12%', left: '4%', width: 18, height: 18, background: 'var(--pastel-pink)', animationDelay: '0s', animationDuration: '5s' }} />
      <div className="deco-bubble" style={{ top: '30%', right: '6%', width: 12, height: 12, background: 'var(--pastel-blue)', animationDelay: '1.2s', animationDuration: '4s' }} />
      <div className="deco-bubble" style={{ bottom: '25%', left: '8%', width: 22, height: 22, background: 'var(--pastel-green)', animationDelay: '2.5s', animationDuration: '6s' }} />
      <div className="deco-bubble" style={{ bottom: '15%', right: '7%', width: 14, height: 14, background: 'var(--pastel-purple)', animationDelay: '0.8s', animationDuration: '4.5s' }} />
      <div className="deco-bubble" style={{ top: '55%', left: '3%', width: 10, height: 10, background: 'var(--pastel-yellow)', animationDelay: '3s', animationDuration: '5.5s' }} />
      <div className="deco-bubble" style={{ top: '70%', right: '4%', width: 16, height: 16, background: 'var(--pastel-orange)', animationDelay: '1.8s', animationDuration: '4.2s' }} />
    </div>
  );
}

export default App;
