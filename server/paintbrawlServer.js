// PaintBrawl — Socket.io Server Handler
const { PaintBrawlGame } = require('./paintbrawlEngine');

const rooms = new Map();
const playerRooms = new Map(); // socketId -> roomCode

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do { code = ''; for (let i=0;i<4;i++) code += chars[Math.floor(Math.random()*chars.length)]; } while (rooms.has(code));
  return code;
}

function setupPaintBrawl(io) {
  const ns = io.of('/paintbrawl');

  ns.on('connection', (socket) => {
    console.log(`🎨 PaintBrawl connected: ${socket.id}`);

    socket.on('create-room', ({ playerName }, cb) => {
      const code = generateCode();
      const game = new PaintBrawlGame(code);
      const result = game.addPlayer(socket.id, playerName);
      if (result.error) return cb({ success:false, error:result.error });

      rooms.set(code, game);
      playerRooms.set(socket.id, code);
      socket.join(code);
      console.log(`🏠 PB Room ${code} created by ${playerName}`);
      cb({ success:true, roomCode:code, color:result.color, players:game.getPlayerList() });
    });

    socket.on('join-room', ({ roomCode, playerName }, cb) => {
      const code = roomCode.toUpperCase();
      const game = rooms.get(code);
      if (!game) return cb({ success:false, error:'Room not found!' });
      const result = game.addPlayer(socket.id, playerName);
      if (result.error) return cb({ success:false, error:result.error });

      playerRooms.set(socket.id, code);
      socket.join(code);
      const players = game.getPlayerList();
      socket.to(code).emit('player-joined', { players });
      console.log(`👋 ${playerName} joined PB room ${code}`);
      cb({ success:true, roomCode:code, color:result.color, players });
    });

    socket.on('start-game', ({ roomCode }, cb) => {
      const game = rooms.get(roomCode);
      if (!game) return cb({ success:false, error:'Room not found!' });
      const result = game.startGame();
      if (result.error) return cb({ success:false, error:result.error });

      ns.to(roomCode).emit('game-started', { map:result.map, zone:result.zone });
      console.log(`🎮 PB game started in ${roomCode}`);

      // Start broadcasting game state
      const stateInterval = setInterval(() => {
        if (game.state !== 'playing') {
          clearInterval(stateInterval);
          const finalState = game.getState();
          ns.to(roomCode).emit('game-state', finalState);
          ns.to(roomCode).emit('game-over', { winner:game.winner, players:game.getPlayerList() });
          return;
        }
        ns.to(roomCode).emit('game-state', game.getState());
      }, 1000/30); // Broadcast at 30fps to save bandwidth

      game._broadcastInterval = stateInterval;
      cb({ success:true });
    });

    socket.on('player-input', (input) => {
      const code = playerRooms.get(socket.id);
      if (!code) return;
      const game = rooms.get(code);
      if (game) game.setInput(socket.id, input);
    });

    socket.on('play-again', ({ roomCode }) => {
      const game = rooms.get(roomCode);
      if (!game) return;
      game.destroy();
      if (game._broadcastInterval) clearInterval(game._broadcastInterval);

      // Reset to lobby
      const newGame = new PaintBrawlGame(roomCode);
      for (const [sid, p] of game.players) {
        newGame.addPlayer(sid, p.name);
      }
      rooms.set(roomCode, newGame);
      ns.to(roomCode).emit('back-to-lobby', { players: newGame.getPlayerList() });
    });

    socket.on('disconnect', () => {
      const code = playerRooms.get(socket.id);
      if (code) {
        const game = rooms.get(code);
        if (game) {
          game.removePlayer(socket.id);
          if (game.players.size === 0) {
            game.destroy();
            if (game._broadcastInterval) clearInterval(game._broadcastInterval);
            rooms.delete(code);
            console.log(`🗑️  PB Room ${code} deleted (empty)`);
          } else {
            ns.to(code).emit('player-left', { players: game.getPlayerList() });
          }
        }
        playerRooms.delete(socket.id);
      }
      console.log(`👋 PB disconnected: ${socket.id}`);
    });
  });
}

module.exports = { setupPaintBrawl };
