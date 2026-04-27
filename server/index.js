const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const gm = require('./gameManager');
const { setupPaintBrawl } = require('./paintbrawlServer');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  maxHttpBufferSize: 5e6, // 5MB for canvas data
});

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'BrawlArts server running 🎨 — InkSus + PaintBrawl' });
});

// Setup PaintBrawl namespace
setupPaintBrawl(io);

// Active timers per room
const roomTimers = new Map();

function clearRoomTimer(roomCode) {
  const timer = roomTimers.get(roomCode);
  if (timer) {
    clearInterval(timer.interval);
    clearTimeout(timer.timeout);
    roomTimers.delete(roomCode);
  }
}

function startRoomTimer(roomCode, durationSec, onTick, onEnd) {
  clearRoomTimer(roomCode);
  
  let remaining = durationSec;
  
  const interval = setInterval(() => {
    remaining--;
    onTick(remaining);
    if (remaining <= 0) {
      clearInterval(interval);
    }
  }, 1000);

  const timeout = setTimeout(() => {
    clearInterval(interval);
    roomTimers.delete(roomCode);
    onEnd();
  }, durationSec * 1000);

  roomTimers.set(roomCode, { interval, timeout, remaining });
}

io.on('connection', (socket) => {
  console.log(`✏️  Player connected: ${socket.id}`);

  // === CREATE ROOM ===
  socket.on('create-room', ({ playerName }, callback) => {
    const room = gm.createRoom(socket.id, playerName);
    socket.join(room.code);
    console.log(`🏠 Room ${room.code} created by ${playerName}`);
    callback({
      success: true,
      roomCode: room.code,
      player: room.players[0],
      players: room.players,
    });
  });

  // === JOIN ROOM ===
  socket.on('join-room', ({ roomCode, playerName }, callback) => {
    const code = roomCode.toUpperCase();
    const result = gm.joinRoom(code, socket.id, playerName);
    
    if (result.error) {
      callback({ success: false, error: result.error });
      return;
    }

    socket.join(code);
    const newPlayer = result.room.players.find(p => p.id === socket.id);
    
    console.log(`👋 ${playerName} joined room ${code}`);
    
    // Notify everyone in the room
    socket.to(code).emit('player-joined', {
      player: newPlayer,
      players: result.room.players,
    });

    callback({
      success: true,
      roomCode: code,
      player: newPlayer,
      players: result.room.players,
      host: result.room.host,
    });
  });

  // === START GAME ===
  socket.on('start-game', ({ roomCode }, callback) => {
    const result = gm.startGame(roomCode);
    
    if (result.error) {
      callback({ success: false, error: result.error });
      return;
    }

    console.log(`🎮 Game started in room ${roomCode} — Round ${result.room.currentRound}`);

    // Send roles privately to each player
    result.roles.forEach(role => {
      io.to(role.playerId).emit('role-assigned', {
        isLiar: role.isLiar,
        word: role.word,
        hint: role.hint,
        round: result.room.currentRound,
        totalRounds: result.room.totalRounds,
      });
    });

    // Broadcast phase change
    io.to(roomCode).emit('phase-change', { phase: 'roleReveal' });

    // Auto-advance to drawing phase after 6 seconds
    setTimeout(() => {
      gm.setPhase(roomCode, 'drawing');
      io.to(roomCode).emit('phase-change', { phase: 'drawing' });
      
      // Start drawing timer (60 seconds)
      startRoomTimer(roomCode, 60,
        (remaining) => {
          io.to(roomCode).emit('timer-tick', { remaining, phase: 'drawing' });
        },
        () => {
          // Time's up — force submit and move to reveal
          console.log(`⏰ Drawing time up in room ${roomCode}`);
          io.to(roomCode).emit('drawing-time-up');
          
          // Short delay then reveal
          setTimeout(() => {
            const drawings = gm.getDrawings(roomCode);
            gm.setPhase(roomCode, 'reveal');
            io.to(roomCode).emit('phase-change', { phase: 'reveal' });
            io.to(roomCode).emit('reveal-drawings', { drawings });
          }, 2000);
        }
      );
    }, 6000);

    callback({ success: true });
  });

  // === SUBMIT DRAWING ===
  socket.on('submit-drawing', ({ roomCode, imageData }) => {
    const result = gm.submitDrawing(roomCode, socket.id, imageData);
    if (result.error) return;

    io.to(roomCode).emit('drawing-submitted', {
      playerId: socket.id,
      submittedCount: result.room.players.filter(p => p.drawing).length,
      totalCount: result.room.players.filter(p => p.connected).length,
    });

    // If all drawings submitted, skip to reveal early
    if (result.allSubmitted) {
      clearRoomTimer(roomCode);
      
      setTimeout(() => {
        const drawings = gm.getDrawings(roomCode);
        gm.setPhase(roomCode, 'reveal');
        io.to(roomCode).emit('phase-change', { phase: 'reveal' });
        io.to(roomCode).emit('reveal-drawings', { drawings });
      }, 1000);
    }
  });

  // === REVEAL DONE (client signals it finished showing all drawings) ===
  socket.on('reveal-done', ({ roomCode }) => {
    const room = gm.getRoom(roomCode);
    if (!room || room.phase !== 'reveal') return;
    
    gm.setPhase(roomCode, 'voting');
    io.to(roomCode).emit('phase-change', { phase: 'voting' });

    // Start voting timer (30 seconds)
    startRoomTimer(roomCode, 30,
      (remaining) => {
        io.to(roomCode).emit('timer-tick', { remaining, phase: 'voting' });
      },
      () => {
        // Force tally even if not everyone voted
        const results = gm.tallyVotes(roomCode);
        gm.setPhase(roomCode, 'results');
        io.to(roomCode).emit('phase-change', { phase: 'results' });
        io.to(roomCode).emit('round-results', results);
      }
    );
  });

  // === SUBMIT VOTE ===
  socket.on('submit-vote', ({ roomCode, suspectId }, callback) => {
    const result = gm.submitVote(roomCode, socket.id, suspectId);
    
    if (result.error) {
      callback?.({ success: false, error: result.error });
      return;
    }

    io.to(roomCode).emit('vote-recorded', {
      voterId: socket.id,
      votedCount: Object.keys(result.room.votes).length,
      totalCount: result.room.players.filter(p => p.connected).length,
    });

    callback?.({ success: true });

    // If all votes in, tally immediately
    if (result.allVoted) {
      clearRoomTimer(roomCode);
      
      setTimeout(() => {
        const results = gm.tallyVotes(roomCode);
        gm.setPhase(roomCode, 'results');
        io.to(roomCode).emit('phase-change', { phase: 'results' });
        io.to(roomCode).emit('round-results', results);
      }, 1000);
    }
  });

  // === NEXT ROUND ===
  socket.on('next-round', ({ roomCode }) => {
    const result = gm.resetForNextRound(roomCode);
    if (result.error) return;

    console.log(`🔄 Round ${result.room.currentRound} starting in room ${roomCode}`);

    // Send roles privately
    result.roles.forEach(role => {
      io.to(role.playerId).emit('role-assigned', {
        isLiar: role.isLiar,
        word: role.word,
        hint: role.hint,
        round: result.room.currentRound,
        totalRounds: result.room.totalRounds,
      });
    });

    io.to(roomCode).emit('phase-change', { phase: 'roleReveal' });

    // Auto-advance to drawing phase after 6 seconds
    setTimeout(() => {
      gm.setPhase(roomCode, 'drawing');
      io.to(roomCode).emit('phase-change', { phase: 'drawing' });
      
      startRoomTimer(roomCode, 60,
        (remaining) => {
          io.to(roomCode).emit('timer-tick', { remaining, phase: 'drawing' });
        },
        () => {
          io.to(roomCode).emit('drawing-time-up');
          setTimeout(() => {
            const drawings = gm.getDrawings(roomCode);
            gm.setPhase(roomCode, 'reveal');
            io.to(roomCode).emit('phase-change', { phase: 'reveal' });
            io.to(roomCode).emit('reveal-drawings', { drawings });
          }, 2000);
        }
      );
    }, 6000);
  });

  // === PLAY AGAIN ===
  socket.on('play-again', ({ roomCode }) => {
    const room = gm.resetGame(roomCode);
    if (!room) return;
    
    clearRoomTimer(roomCode);
    io.to(roomCode).emit('phase-change', { phase: 'lobby' });
    io.to(roomCode).emit('game-reset', {
      players: room.players,
      host: room.host,
    });
  });

  // === DISCONNECT ===
  socket.on('disconnect', () => {
    console.log(`👋 Player disconnected: ${socket.id}`);
    const result = gm.removePlayer(socket.id);
    if (result && result.room) {
      io.to(result.code).emit('player-left', {
        player: result.removedPlayer,
        players: result.room.players,
        host: result.room.host,
      });
    }
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`\n🎨 Lie Artist server running on http://localhost:${PORT}\n`);
});
