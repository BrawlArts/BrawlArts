// ============================================
// PaintBrawl — Map Definitions
// Predefined maps for different player counts
// ============================================

const MAPS = {
  small: {
    width: 800,
    height: 600,
    walls: [
      { x: 250, y: 180, w: 80, h: 20 },
      { x: 470, y: 180, w: 80, h: 20 },
      { x: 350, y: 300, w: 100, h: 20 },
      { x: 200, y: 400, w: 20, h: 80 },
      { x: 580, y: 400, w: 20, h: 80 },
    ],
    spawnPoints: [
      { x: 100, y: 100 },
      { x: 700, y: 500 },
      { x: 100, y: 500 },
      { x: 700, y: 100 },
    ],
  },

  medium: {
    width: 1200,
    height: 800,
    walls: [
      { x: 300, y: 200, w: 120, h: 20 },
      { x: 780, y: 200, w: 120, h: 20 },
      { x: 520, y: 380, w: 160, h: 20 },
      { x: 200, y: 500, w: 20, h: 120 },
      { x: 980, y: 500, w: 20, h: 120 },
      { x: 400, y: 600, w: 80, h: 20 },
      { x: 720, y: 600, w: 80, h: 20 },
      { x: 550, y: 150, w: 20, h: 100 },
    ],
    spawnPoints: [
      { x: 100, y: 100 },
      { x: 1100, y: 700 },
      { x: 100, y: 700 },
      { x: 1100, y: 100 },
      { x: 600, y: 100 },
      { x: 600, y: 700 },
    ],
  },

  large: {
    width: 1600,
    height: 1000,
    walls: [
      { x: 300, y: 250, w: 140, h: 20 },
      { x: 1160, y: 250, w: 140, h: 20 },
      { x: 700, y: 200, w: 200, h: 20 },
      { x: 300, y: 700, w: 140, h: 20 },
      { x: 1160, y: 700, w: 140, h: 20 },
      { x: 700, y: 780, w: 200, h: 20 },
      { x: 500, y: 450, w: 20, h: 120 },
      { x: 1080, y: 450, w: 20, h: 120 },
      { x: 750, y: 400, w: 100, h: 100 },
      { x: 200, y: 450, w: 20, h: 100 },
      { x: 1380, y: 450, w: 20, h: 100 },
    ],
    spawnPoints: [
      { x: 100, y: 100 },
      { x: 1500, y: 900 },
      { x: 100, y: 900 },
      { x: 1500, y: 100 },
      { x: 800, y: 100 },
      { x: 800, y: 900 },
      { x: 100, y: 500 },
      { x: 1500, y: 500 },
    ],
  },
};

// Player colors — pastel, friendly
const PLAYER_COLORS = [
  '#FF6B6B', // coral red
  '#4ECDC4', // teal
  '#FFE66D', // yellow
  '#A78BFA', // purple
  '#F472B6', // pink
  '#34D399', // green
  '#FB923C', // orange
  '#60A5FA', // blue
];

function getMapForPlayerCount(count) {
  if (count <= 2) return { ...MAPS.small };
  if (count <= 4) return { ...MAPS.medium };
  return { ...MAPS.large };
}

function getSpawnPoint(map, index) {
  return map.spawnPoints[index % map.spawnPoints.length];
}

function getPlayerColor(index) {
  return PLAYER_COLORS[index % PLAYER_COLORS.length];
}

module.exports = {
  MAPS,
  PLAYER_COLORS,
  getMapForPlayerCount,
  getSpawnPoint,
  getPlayerColor,
};
