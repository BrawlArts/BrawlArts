import { useState, useEffect, useCallback } from 'react';
import socket from './socket';
import Lobby from './components/Lobby';
import RoleReveal from './components/RoleReveal';
import DrawingPhase from './components/DrawingPhase';
import RevealPhase from './components/RevealPhase';
import VotingPhase from './components/VotingPhase';
import Results from './components/Results';
import './App.css';

function App() {
  // Connection
  const [connected, setConnected] = useState(socket.connected);

  // Game state
  const [phase, setPhase] = useState('lobby');
  const [roomCode, setRoomCode] = useState(null);
  const [player, setPlayer] = useState(null);
  const [players, setPlayers] = useState([]);
  const [host, setHost] = useState(null);

  // Role state
  const [roleData, setRoleData] = useState(null);

  // Drawing state
  const [timer, setTimer] = useState(0);
  const [drawings, setDrawings] = useState([]);
  const [submittedCount, setSubmittedCount] = useState(0);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  // Voting state
  const [hasVoted, setHasVoted] = useState(false);
  const [votedCount, setVotedCount] = useState(0);

  // Results
  const [results, setResults] = useState(null);

  // === Socket event listeners ===
  useEffect(() => {
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('phase-change', ({ phase: newPhase }) => {
      console.log(`📍 Phase: ${newPhase}`);
      setPhase(newPhase);
      
      // Reset phase-specific state
      if (newPhase === 'drawing') {
        setHasSubmitted(false);
        setSubmittedCount(0);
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

    socket.on('player-joined', ({ player: newPlayer, players: allPlayers }) => {
      setPlayers(allPlayers);
    });

    socket.on('player-left', ({ player: leftPlayer, players: allPlayers, host: newHost }) => {
      setPlayers(allPlayers);
      setHost(newHost);
    });

    socket.on('role-assigned', (data) => {
      setRoleData(data);
    });

    socket.on('timer-tick', ({ remaining, phase: timerPhase }) => {
      setTimer(remaining);
    });

    socket.on('drawing-time-up', () => {
      setTimer(0);
    });

    socket.on('drawing-submitted', ({ submittedCount: count, totalCount }) => {
      setSubmittedCount(count);
    });

    socket.on('reveal-drawings', ({ drawings: allDrawings }) => {
      setDrawings(allDrawings);
    });

    socket.on('vote-recorded', ({ votedCount: count, totalCount }) => {
      setVotedCount(count);
    });

    socket.on('round-results', (data) => {
      setResults(data);
    });

    socket.on('game-reset', ({ players: allPlayers, host: newHost }) => {
      setPlayers(allPlayers);
      setHost(newHost);
      setRoleData(null);
      setDrawings([]);
      setResults(null);
      setHasSubmitted(false);
      setHasVoted(false);
      setTimer(0);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('phase-change');
      socket.off('player-joined');
      socket.off('player-left');
      socket.off('role-assigned');
      socket.off('timer-tick');
      socket.off('drawing-time-up');
      socket.off('drawing-submitted');
      socket.off('reveal-drawings');
      socket.off('vote-recorded');
      socket.off('round-results');
      socket.off('game-reset');
    };
  }, []);

  // === Handlers ===
  const handleRoomCreated = useCallback((data) => {
    setRoomCode(data.roomCode);
    setPlayer(data.player);
    setPlayers(data.players);
    setHost(socket.id);
  }, []);

  const handleRoomJoined = useCallback((data) => {
    setRoomCode(data.roomCode);
    setPlayer(data.player);
    setPlayers(data.players);
    setHost(data.host);
  }, []);

  const handleStartGame = useCallback(() => {
    socket.emit('start-game', { roomCode }, (res) => {
      if (!res.success) {
        alert(res.error);
      }
    });
  }, [roomCode]);

  const handleSubmitDrawing = useCallback((imageData) => {
    if (hasSubmitted) return;
    setHasSubmitted(true);
    socket.emit('submit-drawing', { roomCode, imageData });
  }, [roomCode, hasSubmitted]);

  const handleRevealDone = useCallback(() => {
    socket.emit('reveal-done', { roomCode });
  }, [roomCode]);

  const handleVote = useCallback((suspectId) => {
    if (hasVoted) return;
    setHasVoted(true);
    socket.emit('submit-vote', { roomCode, suspectId }, (res) => {
      if (res && !res.success) {
        setHasVoted(false);
      }
    });
  }, [roomCode, hasVoted]);

  const handleNextRound = useCallback(() => {
    socket.emit('next-round', { roomCode });
  }, [roomCode]);

  const handlePlayAgain = useCallback(() => {
    socket.emit('play-again', { roomCode });
  }, [roomCode]);

  const copyRoomCode = () => {
    if (roomCode) {
      navigator.clipboard?.writeText(roomCode);
    }
  };

  // === Render current phase ===
  const renderPhase = () => {
    switch (phase) {
      case 'lobby':
        return (
          <Lobby
            roomCode={roomCode}
            player={player}
            players={players}
            isHost={host === socket.id}
            onRoomCreated={handleRoomCreated}
            onRoomJoined={handleRoomJoined}
            onStartGame={handleStartGame}
          />
        );

      case 'roleReveal':
        return (
          <RoleReveal
            roleData={roleData}
            playerCount={players.length}
          />
        );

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
            isHost={host === socket.id}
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
            myId={socket.id}
          />
        );

      case 'results':
        return (
          <Results
            results={results}
            isHost={host === socket.id}
            onNextRound={handleNextRound}
            onPlayAgain={handlePlayAgain}
            roleData={roleData}
          />
        );

      default:
        return <Lobby
          roomCode={roomCode}
          player={player}
          players={players}
          isHost={host === socket.id}
          onRoomCreated={handleRoomCreated}
          onRoomJoined={handleRoomJoined}
          onStartGame={handleStartGame}
        />;
    }
  };

  return (
    <div className="app-container">
      {/* Fake Browser Bar */}
      <div className="fake-browser-bar">
        <div className="browser-dots">
          <div className="browser-dot red" />
          <div className="browser-dot yellow" />
          <div className="browser-dot green" />
        </div>
        <div className="browser-url-bar">
          <span className="lock-icon">🔒</span>
          <span>lie-artist.party/play</span>
        </div>
        {roomCode && (
          <div className="room-code-display" onClick={copyRoomCode} title="Click to copy!">
            🏠 {roomCode}
            <span className="copy-hint">tap to copy</span>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="main-content">
        {renderPhase()}
      </div>

      {/* Connection Status */}
      {!connected && (
        <div className="connection-status disconnected">
          ❌ Disconnected — reconnecting...
        </div>
      )}

      {/* Decorative elements */}
      <span className="deco-star" style={{ top: '15%', left: '5%', animationDelay: '0s' }}>✦</span>
      <span className="deco-star" style={{ top: '25%', right: '8%', animationDelay: '1s' }}>✧</span>
      <span className="deco-star" style={{ bottom: '20%', left: '10%', animationDelay: '2s' }}>⋆</span>
      <span className="deco-star" style={{ bottom: '30%', right: '5%', animationDelay: '0.5s' }}>✦</span>
    </div>
  );
}

export default App;
