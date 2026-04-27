// ============================================
// Game Logic — runs on the HOST client only
// Manages room state, roles, scoring, etc.
// ============================================

const AVATARS = ['🐱', '🐶', '🐸', '🐵', '🐷', '🐰', '🦊', '🐻', '🐼', '🐨', '🦄', '🐙'];

const WORDS = [
  { word: "cursed banana", category: "Food", hint: "something yellow you eat" },
  { word: "flying pizza", category: "Food", hint: "Italian fast food" },
  { word: "spaghetti tornado", category: "Food", hint: "pasta gone wrong" },
  { word: "evil cupcake", category: "Food", hint: "sweet little treat" },
  { word: "radioactive sushi", category: "Food", hint: "Japanese delicacy" },
  { word: "melting ice cream", category: "Food", hint: "cold dessert" },
  { word: "burger with legs", category: "Food", hint: "American classic" },
  { word: "angry taco", category: "Food", hint: "Mexican food" },
  { word: "haunted donut", category: "Food", hint: "round and sweet" },
  { word: "disco broccoli", category: "Food", hint: "green veggie" },
  { word: "zombie cat", category: "Animals", hint: "fluffy pet" },
  { word: "buff hamster", category: "Animals", hint: "tiny rodent" },
  { word: "detective penguin", category: "Animals", hint: "tuxedo bird" },
  { word: "skateboarding dog", category: "Animals", hint: "man's best friend" },
  { word: "wizard owl", category: "Animals", hint: "wise night bird" },
  { word: "pirate parrot", category: "Animals", hint: "colorful talker" },
  { word: "ninja turtle", category: "Animals", hint: "slow shelled reptile" },
  { word: "karate goldfish", category: "Animals", hint: "bowl swimmer" },
  { word: "dancing spider", category: "Animals", hint: "eight-legged creature" },
  { word: "astronaut monkey", category: "Animals", hint: "banana lover" },
  { word: "baby dragon", category: "Fantasy", hint: "mythical fire creature" },
  { word: "grumpy unicorn", category: "Fantasy", hint: "magical horse" },
  { word: "tired fairy", category: "Fantasy", hint: "tiny winged being" },
  { word: "lost ghost", category: "Fantasy", hint: "transparent spooky thing" },
  { word: "rubber sword", category: "Fantasy", hint: "a weapon but not really" },
  { word: "melting castle", category: "Fantasy", hint: "royal building" },
  { word: "friendly vampire", category: "Fantasy", hint: "night creature with fangs" },
  { word: "exploding potion", category: "Fantasy", hint: "magical bottle" },
  { word: "screaming mushroom", category: "Fantasy", hint: "forest fungi" },
  { word: "rainbow goblin", category: "Fantasy", hint: "small green troublemaker" },
  { word: "floating couch", category: "Objects", hint: "living room furniture" },
  { word: "evil alarm clock", category: "Objects", hint: "morning enemy" },
  { word: "haunted television", category: "Objects", hint: "screen you watch" },
  { word: "rocket toaster", category: "Objects", hint: "kitchen gadget" },
  { word: "sentient lamp", category: "Objects", hint: "light source" },
  { word: "crying umbrella", category: "Objects", hint: "rain protection" },
  { word: "invisible chair", category: "Objects", hint: "something you sit on" },
  { word: "musical toilet", category: "Objects", hint: "bathroom essential" },
  { word: "angry mailbox", category: "Objects", hint: "letter holder" },
  { word: "turbo vacuum", category: "Objects", hint: "floor cleaner" },
  { word: "clown dentist", category: "People", hint: "someone who fixes teeth" },
  { word: "surfing chef", category: "People", hint: "professional cook" },
  { word: "sleeping superhero", category: "People", hint: "person with powers" },
  { word: "crying bodybuilder", category: "People", hint: "very strong person" },
  { word: "tiny giant", category: "People", hint: "someone very big" },
  { word: "confused wizard", category: "People", hint: "magic user" },
  { word: "dancing robot", category: "People", hint: "mechanical human" },
  { word: "sneezing ninja", category: "People", hint: "silent warrior" },
  { word: "underwater firefighter", category: "People", hint: "puts out fires" },
  { word: "time-traveling mailman", category: "People", hint: "delivers letters" },
  { word: "pineapple spaceship", category: "Weird", hint: "tropical + sky" },
  { word: "volcano bathtub", category: "Weird", hint: "hot + water" },
  { word: "cloud sandwich", category: "Weird", hint: "sky + food" },
  { word: "tornado in a jar", category: "Weird", hint: "weather + container" },
  { word: "moon bicycle", category: "Weird", hint: "space + vehicle" },
  { word: "lava lamp dog", category: "Weird", hint: "groovy + pet" },
  { word: "thunderstorm cake", category: "Weird", hint: "weather + dessert" },
  { word: "cactus phone", category: "Weird", hint: "spiky + gadget" },
  { word: "submarine sandwich (literal)", category: "Weird", hint: "underwater + lunch" },
  { word: "rainbow chainsaw", category: "Weird", hint: "colorful + tool" },
];

export class GameManager {
  constructor() {
    this.players = [];
    this.currentRound = 0;
    this.totalRounds = 5;
    this.currentWord = null;
    this.liarId = null;
    this.votes = {};
    this.usedWordIndices = [];
    this.drawingsReceived = new Set();
    this.roundHistory = [];
  }

  addPlayer(clientId, name, isHost) {
    if (this.players.find(p => p.id === clientId)) return;
    const avatar = AVATARS[this.players.length % AVATARS.length];
    this.players.push({
      id: clientId,
      name,
      score: 0,
      avatar,
      isHost,
      connected: true,
    });
    return avatar;
  }

  getPlayer(clientId) {
    return this.players.find(p => p.id === clientId);
  }

  removePlayer(clientId) {
    this.players = this.players.filter(p => p.id !== clientId);
  }

  getPlayers() {
    return this.players.filter(p => p.connected);
  }

  startGame() {
    if (this.players.length < 3) return { error: 'Need at least 3 players!' };
    this.currentRound = 0;
    this.players.forEach(p => { p.score = 0; });
    this.usedWordIndices = [];
    this.roundHistory = [];
    return this.assignRoles();
  }

  assignRoles() {
    const active = this.getPlayers();
    const liarIdx = Math.floor(Math.random() * active.length);
    this.liarId = active[liarIdx].id;

    // Pick random unused word
    const available = WORDS.map((w, i) => ({ ...w, _i: i }))
      .filter((_, i) => !this.usedWordIndices.includes(i));
    const pick = available.length > 0
      ? available[Math.floor(Math.random() * available.length)]
      : WORDS[Math.floor(Math.random() * WORDS.length)];

    this.currentWord = pick;
    if (pick._i !== undefined) this.usedWordIndices.push(pick._i);

    this.votes = {};
    this.drawingsReceived = new Set();
    this.currentRound++;

    const roles = active.map(p => ({
      playerId: p.id,
      isLiar: p.id === this.liarId,
      word: p.id === this.liarId ? null : pick.word,
      hint: p.id === this.liarId ? `Category: ${pick.category} — "${pick.hint}"` : null,
    }));

    return { roles, round: this.currentRound, totalRounds: this.totalRounds };
  }

  recordDrawing(playerId) {
    this.drawingsReceived.add(playerId);
    return this.drawingsReceived.size >= this.getPlayers().length;
  }

  submitVote(voterId, suspectId) {
    if (voterId === suspectId) return { error: "Can't vote for yourself!" };
    this.votes[voterId] = suspectId;
    const allVoted = Object.keys(this.votes).length >= this.getPlayers().length;
    return { allVoted };
  }

  tallyVotes() {
    const voteCounts = {};
    this.players.forEach(p => { voteCounts[p.id] = 0; });
    Object.values(this.votes).forEach(id => {
      voteCounts[id] = (voteCounts[id] || 0) + 1;
    });

    let maxVotes = 0, mostVotedId = null, isTie = false;
    for (const [pid, count] of Object.entries(voteCounts)) {
      if (count > maxVotes) { maxVotes = count; mostVotedId = pid; isTie = false; }
      else if (count === maxVotes && count > 0) { isTie = true; }
    }

    const liarCaught = !isTie && mostVotedId === this.liarId;
    const liar = this.players.find(p => p.id === this.liarId);
    const scoreChanges = {};
    this.players.forEach(p => { scoreChanges[p.id] = 0; });

    if (liarCaught) {
      Object.entries(this.votes).forEach(([voterId, suspectId]) => {
        if (suspectId === this.liarId) {
          scoreChanges[voterId] = 2;
          const p = this.players.find(pl => pl.id === voterId);
          if (p) p.score += 2;
        }
      });
    } else {
      scoreChanges[this.liarId] = 3;
      if (liar) liar.score += 3;
      const innocentVotes = Object.values(this.votes).filter(id => id !== this.liarId).length;
      scoreChanges[this.liarId] += innocentVotes;
      if (liar) liar.score += innocentVotes;
    }

    const voteBreakdown = Object.entries(this.votes).map(([voterId, suspectId]) => ({
      voterName: this.players.find(p => p.id === voterId)?.name || '?',
      voterId,
      suspectName: this.players.find(p => p.id === suspectId)?.name || '?',
      suspectId,
    }));

    const awards = this._generateAwards(voteCounts);
    const isGameOver = this.currentRound >= this.totalRounds;

    this.roundHistory.push({
      round: this.currentRound, word: this.currentWord.word,
      liarId: this.liarId, liarCaught,
    });

    return {
      liarId: this.liarId, liarName: liar?.name, liarCaught, isTie,
      word: this.currentWord.word, voteCounts, voteBreakdown, scoreChanges,
      awards, isGameOver,
      scoreboard: this.players.map(p => ({
        id: p.id, name: p.name, avatar: p.avatar, score: p.score,
      })).sort((a, b) => b.score - a.score),
    };
  }

  _generateAwards(voteCounts) {
    const awards = [];
    const active = this.getPlayers();

    let maxV = 0, mostSuspicious = null;
    for (const [id, c] of Object.entries(voteCounts)) {
      if (c > maxV && id !== this.liarId) { maxV = c; mostSuspicious = id; }
    }
    if (mostSuspicious && maxV > 0) {
      const p = this.players.find(pl => pl.id === mostSuspicious);
      if (p) awards.push({ label: "Most Suspicious Drawing 🕵️", player: p.name });
    }

    const funAwards = ["Worst Artist 💀", "Picasso's Evil Twin 🎨", "Drawing Crime Suspect 🚨",
      "Abstract Genius 🧠", "Finger Painting Champion 👶", "Art School Dropout 📐"];
    const rp = active[Math.floor(Math.random() * active.length)];
    awards.push({ label: funAwards[Math.floor(Math.random() * funAwards.length)], player: rp.name });

    const liar = this.players.find(p => p.id === this.liarId);
    if ((voteCounts[this.liarId] || 0) === 0 && liar) {
      awards.push({ label: "Master of Deception 🎭", player: liar.name });
    }
    return awards;
  }

  resetGame() {
    this.currentRound = 0;
    this.currentWord = null;
    this.liarId = null;
    this.votes = {};
    this.usedWordIndices = [];
    this.drawingsReceived = new Set();
    this.roundHistory = [];
    this.players.forEach(p => { p.score = 0; });
  }
}
