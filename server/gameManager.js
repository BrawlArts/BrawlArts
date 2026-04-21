const { getRandomWord } = require('./wordBank');

// In-memory room store
const rooms = new Map();

// Generate a random 4-character room code
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No I/O/0/1 to avoid confusion
  let code;
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
  } while (rooms.has(code));
  return code;
}

// Simple doodle avatar assignment
const AVATARS = ['🐱', '🐶', '🐸', '🐵', '🐷', '🐰', '🦊', '🐻', '🐼', '🐨', '🦄', '🐙'];

function createRoom(hostId, hostName) {
  const code = generateRoomCode();
  const room = {
    code,
    host: hostId,
    players: [{
      id: hostId,
      name: hostName,
      score: 0,
      drawing: null,
      avatar: AVATARS[0],
      connected: true,
    }],
    phase: 'lobby',
    currentRound: 0,
    totalRounds: 5,
    currentWord: null,
    liarId: null,
    votes: {},
    usedWordIndices: [],
    roundHistory: [],
  };
  rooms.set(code, room);
  return room;
}

function joinRoom(code, playerId, playerName) {
  const room = rooms.get(code);
  if (!room) return { error: 'Room not found!' };
  if (room.phase !== 'lobby') return { error: 'Game already in progress!' };
  if (room.players.length >= 10) return { error: 'Room is full! (max 10)' };
  if (room.players.find(p => p.name.toLowerCase() === playerName.toLowerCase())) {
    return { error: 'Name already taken!' };
  }

  const avatarIndex = room.players.length % AVATARS.length;
  room.players.push({
    id: playerId,
    name: playerName,
    score: 0,
    drawing: null,
    avatar: AVATARS[avatarIndex],
    connected: true,
  });

  return { room };
}

function removePlayer(playerId) {
  for (const [code, room] of rooms) {
    const index = room.players.findIndex(p => p.id === playerId);
    if (index !== -1) {
      const player = room.players[index];
      
      if (room.phase === 'lobby') {
        room.players.splice(index, 1);
        // If host left, assign new host
        if (room.host === playerId && room.players.length > 0) {
          room.host = room.players[0].id;
        }
      } else {
        // Mark as disconnected during game
        player.connected = false;
      }

      // Delete empty rooms
      if (room.players.filter(p => p.connected).length === 0) {
        rooms.delete(code);
        return { code, room: null, removedPlayer: player };
      }

      return { code, room, removedPlayer: player };
    }
  }
  return null;
}

function getRoom(code) {
  return rooms.get(code);
}

function getRoomByPlayerId(playerId) {
  for (const [code, room] of rooms) {
    if (room.players.find(p => p.id === playerId)) {
      return room;
    }
  }
  return null;
}

function startGame(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return { error: 'Room not found' };
  if (room.players.length < 3) return { error: 'Need at least 3 players!' };
  
  room.currentRound = 0;
  room.players.forEach(p => { p.score = 0; });
  room.usedWordIndices = [];
  room.roundHistory = [];
  
  return assignRoles(roomCode);
}

function assignRoles(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return { error: 'Room not found' };

  const activePlayers = room.players.filter(p => p.connected);
  
  // Pick random liar
  const liarIndex = Math.floor(Math.random() * activePlayers.length);
  room.liarId = activePlayers[liarIndex].id;

  // Pick random word
  const wordData = getRandomWord(room.usedWordIndices);
  room.currentWord = wordData;
  room.usedWordIndices.push(wordData.index);

  // Reset round state
  room.votes = {};
  room.players.forEach(p => { p.drawing = null; });
  room.currentRound++;
  room.phase = 'roleReveal';

  return {
    room,
    roles: activePlayers.map(p => ({
      playerId: p.id,
      isLiar: p.id === room.liarId,
      word: p.id === room.liarId ? null : wordData.word,
      hint: p.id === room.liarId ? `Category: ${wordData.category} — "${wordData.hint}"` : null,
    })),
  };
}

function setPhase(roomCode, phase) {
  const room = rooms.get(roomCode);
  if (room) {
    room.phase = phase;
  }
  return room;
}

function submitDrawing(roomCode, playerId, imageData) {
  const room = rooms.get(roomCode);
  if (!room) return { error: 'Room not found' };

  const player = room.players.find(p => p.id === playerId);
  if (!player) return { error: 'Player not found' };

  player.drawing = imageData;

  // Check if all connected players have submitted
  const activePlayers = room.players.filter(p => p.connected);
  const allSubmitted = activePlayers.every(p => p.drawing !== null);

  return { allSubmitted, room };
}

function getDrawings(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return [];

  // Shuffle drawings for anonymous reveal
  const drawings = room.players
    .filter(p => p.connected && p.drawing)
    .map(p => ({
      playerId: p.id,
      playerName: p.name,
      avatar: p.avatar,
      drawing: p.drawing,
    }));

  // Shuffle
  for (let i = drawings.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [drawings[i], drawings[j]] = [drawings[j], drawings[i]];
  }

  return drawings;
}

function submitVote(roomCode, voterId, suspectId) {
  const room = rooms.get(roomCode);
  if (!room) return { error: 'Room not found' };
  if (voterId === suspectId) return { error: "Can't vote for yourself!" };

  room.votes[voterId] = suspectId;

  // Check if all connected players have voted
  const activePlayers = room.players.filter(p => p.connected);
  const allVoted = activePlayers.every(p => room.votes[p.id] !== undefined);

  return { allVoted, room };
}

function tallyVotes(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return { error: 'Room not found' };

  // Count votes per player
  const voteCounts = {};
  room.players.forEach(p => { voteCounts[p.id] = 0; });
  
  Object.values(room.votes).forEach(suspectId => {
    voteCounts[suspectId] = (voteCounts[suspectId] || 0) + 1;
  });

  // Find most voted player
  let maxVotes = 0;
  let mostVotedId = null;
  let isTie = false;
  
  for (const [pid, count] of Object.entries(voteCounts)) {
    if (count > maxVotes) {
      maxVotes = count;
      mostVotedId = pid;
      isTie = false;
    } else if (count === maxVotes && count > 0) {
      isTie = true;
    }
  }

  const liarCaught = !isTie && mostVotedId === room.liarId;
  const liar = room.players.find(p => p.id === room.liarId);

  // Calculate scores
  const scoreChanges = {};
  room.players.forEach(p => { scoreChanges[p.id] = 0; });

  if (liarCaught) {
    // Each player who voted for liar gets +2
    Object.entries(room.votes).forEach(([voterId, suspectId]) => {
      if (suspectId === room.liarId) {
        scoreChanges[voterId] = 2;
        const player = room.players.find(p => p.id === voterId);
        if (player) player.score += 2;
      }
    });
  } else {
    // Liar not caught: liar gets +3
    scoreChanges[room.liarId] = 3;
    if (liar) liar.score += 3;

    // Liar gets +1 per vote on innocent players
    const innocentVotes = Object.values(room.votes).filter(id => id !== room.liarId).length;
    scoreChanges[room.liarId] += innocentVotes;
    if (liar) liar.score += innocentVotes;
  }

  // Build vote breakdown
  const voteBreakdown = Object.entries(room.votes).map(([voterId, suspectId]) => {
    const voter = room.players.find(p => p.id === voterId);
    const suspect = room.players.find(p => p.id === suspectId);
    return {
      voterName: voter?.name || 'Unknown',
      voterId,
      suspectName: suspect?.name || 'Unknown',
      suspectId,
    };
  });

  // Generate fun awards
  const awards = generateAwards(room);

  // Save to round history
  room.roundHistory.push({
    round: room.currentRound,
    word: room.currentWord.word,
    liarId: room.liarId,
    liarName: liar?.name,
    liarCaught,
    voteCounts,
    scoreChanges,
  });

  const isGameOver = room.currentRound >= room.totalRounds;

  return {
    liarId: room.liarId,
    liarName: liar?.name,
    liarCaught,
    isTie,
    word: room.currentWord.word,
    voteCounts,
    voteBreakdown,
    scoreChanges,
    awards,
    isGameOver,
    scoreboard: room.players.map(p => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      score: p.score,
    })).sort((a, b) => b.score - a.score),
  };
}

function generateAwards(room) {
  const awards = [];
  const activePlayers = room.players.filter(p => p.connected);

  // Most votes received (most suspicious)
  const voteCounts = {};
  activePlayers.forEach(p => { voteCounts[p.id] = 0; });
  Object.values(room.votes).forEach(id => { voteCounts[id] = (voteCounts[id] || 0) + 1; });
  
  let maxV = 0, mostSuspicious = null;
  for (const [id, c] of Object.entries(voteCounts)) {
    if (c > maxV && id !== room.liarId) { maxV = c; mostSuspicious = id; }
  }
  if (mostSuspicious) {
    const p = room.players.find(pl => pl.id === mostSuspicious);
    if (p && maxV > 0) awards.push({ label: "Most Suspicious Drawing 🕵️", player: p.name });
  }

  // Random fun awards
  const funAwards = [
    "Worst Artist 💀",
    "Picasso's Evil Twin 🎨",
    "Drawing Crime Suspect 🚨",
    "Abstract Genius 🧠",
    "Finger Painting Champion 👶",
    "Art School Dropout 📐",
  ];
  
  const randomPlayer = activePlayers[Math.floor(Math.random() * activePlayers.length)];
  const randomAward = funAwards[Math.floor(Math.random() * funAwards.length)];
  awards.push({ label: randomAward, player: randomPlayer.name });

  // Liar-specific award
  const liar = room.players.find(p => p.id === room.liarId);
  const liarVotes = voteCounts[room.liarId] || 0;
  if (liarVotes === 0 && liar) {
    awards.push({ label: "Master of Deception 🎭", player: liar.name });
  }

  return awards;
}

function resetForNextRound(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return { error: 'Room not found' };
  return assignRoles(roomCode);
}

function resetGame(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return { error: 'Room not found' };

  room.phase = 'lobby';
  room.currentRound = 0;
  room.currentWord = null;
  room.liarId = null;
  room.votes = {};
  room.usedWordIndices = [];
  room.roundHistory = [];
  room.players.forEach(p => {
    p.score = 0;
    p.drawing = null;
  });

  return room;
}

module.exports = {
  createRoom,
  joinRoom,
  removePlayer,
  getRoom,
  getRoomByPlayerId,
  startGame,
  assignRoles,
  setPhase,
  submitDrawing,
  getDrawings,
  submitVote,
  tallyVotes,
  resetForNextRound,
  resetGame,
};
