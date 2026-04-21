// Word bank for Lie Artist
// Each entry: { word, category, hint }
// hint is what the Liar sees (vague enough to fake, not enough to know)

const words = [
  // Food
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

  // Animals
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

  // Fantasy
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

  // Objects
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

  // People & Jobs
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

  // Weird Combos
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

let lastUsedIndex = -1;

function getRandomWord(excludeIndices = []) {
  const available = words
    .map((w, i) => ({ ...w, _index: i }))
    .filter((_, i) => !excludeIndices.includes(i));
  
  if (available.length === 0) {
    // Reset if all words used
    excludeIndices.length = 0;
    return getRandomWord([]);
  }

  const pick = available[Math.floor(Math.random() * available.length)];
  lastUsedIndex = pick._index;
  
  return {
    word: pick.word,
    category: pick.category,
    hint: pick.hint,
    index: pick._index,
  };
}

function getAllCategories() {
  return [...new Set(words.map(w => w.category))];
}

module.exports = { getRandomWord, getAllCategories, words };
