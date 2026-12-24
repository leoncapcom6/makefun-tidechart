// TIDECHART world: one dense harbor island, five named districts, 48 landmarks.
// The island is a tile grid. Every tile knows its district, its height above the
// tide line, and whether the sea can claim it. Density over size: the whole town
// fits in one establishing shot, and every street is a route decision.

export const GRID_W = 46;
export const GRID_H = 34;

// Tile kinds. ALLEY and BRIDGE are the tide's playthings: an alley is a foot
// street at low water and a boat lane at high water; a stone bridge walks at
// low water and drowns at high water.
export const TILE = {
  SEA: 0, CANAL: 1, STREET: 2, ALLEY: 3, PLAZA: 4, GRASS: 5, SAND: 6,
  DOCK: 7, BRIDGE: 8, BUILDING: 9, ROCK: 10, STAIRS: 11,
};

export const DISTRICTS = [
  { id: 'quay', name: 'Lantern Quay', color: '#f2a65a', roof: ['#c75146', '#e07a4f', '#b84a5e', '#d96c47'],
    wall: ['#ffe8c9', '#ffd9a8', '#fff3dd', '#f7cfa0'], blurb: 'Fishing boats, lantern oil and the morning catch.' },
  { id: 'market', name: 'Saltmarket', color: '#e4572e', roof: ['#a63d40', '#c75146', '#8f4b6e', '#d1603d'],
    wall: ['#fff1d6', '#ffe3ba', '#f9dcc4', '#fff7e8'], blurb: 'Stalls, spice, salt pans and the task board.' },
  { id: 'bell', name: 'Bellheight', color: '#7c5cbf', roof: ['#5e4b8b', '#7c5cbf', '#4a6fa5', '#8661c1'],
    wall: ['#efe9ff', '#e2d9f7', '#f7f2ff', '#dcd2f2'], blurb: 'The bell tower hill, gardens and quiet lanes.' },
  { id: 'gondola', name: "Gondolier's Row", color: '#1d9e8f', roof: ['#177e70', '#1d9e8f', '#2a9d8f', '#14707e'],
    wall: ['#e2f6f0', '#cdeee4', '#f2fbf6', '#d8f1e6'], blurb: 'Canal houses, gondola stations and rope walks.' },
  { id: 'light', name: 'Lighthouse Point', color: '#e9c46a', roof: ['#b5651d', '#c75146', '#8a5a44', '#d96c47'],
    wall: ['#fff6e0', '#ffeec4', '#fdf3d8', '#f7e3b0'], blurb: 'The great lighthouse and the keeper cottages.' },
];

// 48 named landmarks, hand-placed so every district reads at a glance.
// kind drives the little roof-top icon the renderer draws.
export const LANDMARKS = [
  ['Great Lighthouse', 'light', 41, 4, 'lighthouse'], ['Keeper Cottage', 'light', 38, 6, 'house'],
  ['Oil Store', 'light', 39, 8, 'barrel'], ['Signal Mast', 'light', 43, 7, 'mast'],
  ['Fog Bell', 'light', 40, 10, 'bell'], ['Wreck Lookout', 'light', 44, 10, 'tower'],
  ['Tide Gauge Steps', 'light', 36, 9, 'gauge'], ['Gull Roost', 'light', 42, 12, 'gull'],
  ['Bell Tower', 'bell', 9, 5, 'bell'], ['Clock House', 'bell', 12, 7, 'clock'],
  ['Hill Garden', 'bell', 7, 9, 'tree'], ['Astronomer Dome', 'bell', 14, 4, 'dome'],
  ['Old Library', 'bell', 11, 10, 'book'], ['Windmill', 'bell', 5, 6, 'mill'],
  ['Chapel of Tides', 'bell', 15, 9, 'chapel'], ['Stone Stair', 'bell', 13, 12, 'stairs'],
  ['Herb Terraces', 'bell', 6, 12, 'tree'], ['Mapmaker Studio', 'bell', 16, 6, 'map'],
  ['Saltmarket Hall', 'market', 21, 14, 'hall'], ['Task Board', 'market', 20, 16, 'board'],
  ['Spice Arcade', 'market', 24, 13, 'awning'], ['Salt Pans', 'market', 18, 12, 'pan'],
  ['Fountain of Coins', 'market', 22, 17, 'fountain'], ['Baker Row', 'market', 19, 19, 'awning'],
  ['Cheese Vault', 'market', 25, 16, 'barrel'], ['Auction Steps', 'market', 23, 19, 'stairs'],
  ['Tea House', 'market', 17, 15, 'house'], ['Copper Smithy', 'market', 26, 18, 'chimney'],
  ['Lantern Quay Arch', 'quay', 14, 25, 'arch'], ['Fish Market', 'quay', 17, 27, 'awning'],
  ['Net Loft', 'quay', 11, 27, 'house'], ['Harbor Crane', 'quay', 20, 28, 'crane'],
  ['Boatwright Yard', 'quay', 8, 24, 'boat'], ['Lantern Store', 'quay', 15, 23, 'lantern'],
  ['Tide Pool', 'quay', 6, 27, 'pool'], ['Sail Loft', 'quay', 22, 25, 'mast'],
  ['Smokery', 'quay', 12, 21, 'chimney'], ['Customs House', 'quay', 19, 22, 'hall'],
  ['Grand Canal Station', 'gondola', 31, 12, 'gondola'], ['Rope Walk', 'gondola', 34, 15, 'rope'],
  ['Canal Theatre', 'gondola', 33, 19, 'theatre'], ['Glass Blowers', 'gondola', 29, 21, 'chimney'],
  ['East Gondola Dock', 'gondola', 35, 24, 'gondola'], ['Mosaic Bridge', 'gondola', 30, 17, 'bridge'],
  ['Water Garden', 'gondola', 36, 11, 'tree'], ['Ink and Chart Shop', 'gondola', 28, 14, 'map'],
  ['South Gondola Dock', 'gondola', 27, 26, 'gondola'], ['Pearl Exchange', 'gondola', 34, 21, 'hall'],
].map(([name, district, x, y, kind], i) => ({ id: i, name, district, x, y, kind }));

export const GONDOLA_STATIONS = [
  { name: 'Grand Canal Station', x: 31, y: 12 },
  { name: 'Mosaic Bridge Stop', x: 30, y: 17 },
  { name: 'East Gondola Dock', x: 35, y: 24 },
  { name: 'South Gondola Dock', x: 27, y: 26 },
];

// Deterministic seeded random so screenshots and routes are reproducible.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function districtAt(x, y) {
  if (x >= 35 && y <= 14) return 'light';
  if (x >= 27) return 'gondola';
  if (y <= 13 && x <= 18) return 'bell';
  if (y >= 21 && x <= 24) return 'quay';
  return 'market';
}

export function districtById(id) {
  return DISTRICTS.find((d) => d.id === id);
}

// Build the island: ellipse of land in a bright sea, a canal cross cut through
// Gondolier's Row, low alleys that flood, stone bridges that drown, docks where
// feet become boats, and dense building plots coloured by district.
export function buildHarborTown(seed = 20261224) {
  const rand = seededRandom(seed);
  const tiles = [];
  for (let y = 0; y < GRID_H; y++) {
    const row = [];
    for (let x = 0; x < GRID_W; x++) {
      const dx = (x - 22.5) / 21.5, dy = (y - 16.5) / 15.5;
      const shore = dx * dx + dy * dy + (rand() - 0.5) * 0.05;
      const district = districtAt(x, y);
      let kind = TILE.SEA;
      if (shore < 1) {
        kind = TILE.GRASS;
        if (shore > 0.86) kind = TILE.SAND;
        if (district === 'bell' && rand() < 0.5) kind = TILE.GRASS;
        // Street grid: main streets stay dry, alleys sit low and flood.
        if (x % 6 === 2 || y % 5 === 2) kind = TILE.STREET;
        if (x % 6 === 5 || y % 5 === 4) kind = TILE.ALLEY;
        if (x >= 19 && x <= 25 && y >= 13 && y <= 19) kind = TILE.PLAZA;
        if (kind === TILE.GRASS && rand() < 0.74) kind = TILE.BUILDING;
        if (kind === TILE.SAND && rand() < 0.35) kind = TILE.BUILDING;
      }
      row.push({
        x, y, kind, district,
        height: 1 + Math.floor(rand() * 3) + (district === 'bell' ? 1 : 0),
        roof: Math.floor(rand() * 4), wall: Math.floor(rand() * 4),
        tree: rand() < 0.16, lamp: rand() < 0.1, stall: rand() < 0.3,
        seed: rand(),
      });
    }
    tiles.push(row);
  }

  const set = (x, y, kind) => { if (tiles[y] && tiles[y][x]) tiles[y][x].kind = kind; };
  // The canal cross: a north-south channel and an east-west channel.
  for (let y = 4; y <= 29; y++) { set(30, y, TILE.CANAL); set(31, y, TILE.CANAL); }
  for (let x = 6; x <= 39; x++) { set(x, 22, TILE.CANAL); }
  for (let y = 24; y <= 30; y++) { set(24, y, TILE.CANAL); set(25, y, TILE.CANAL); }
  // Stone bridges over the canal: walkable at low water, drowned at high.
  for (const y of [9, 14, 17, 20, 26]) { set(30, y, TILE.BRIDGE); set(31, y, TILE.BRIDGE); }
  for (const x of [12, 18, 33]) set(x, 22, TILE.BRIDGE);
  // Causeway to Lighthouse Point, awash at high tide.
  for (let x = 33; x <= 38; x++) set(x, 8, TILE.BRIDGE);
  // The lighthouse rock: a stone path up from the causeway and a dock below,
  // so the keeper is reachable on foot at low water and by boat at high.
  for (const [x, y] of [[39, 8], [40, 7], [40, 6], [40, 5], [40, 4], [41, 5], [42, 5]]) {
    set(x, y, TILE.STREET);
  }
  set(39, 5, TILE.DOCK);
  set(42, 4, TILE.SAND);
  set(41, 3, TILE.SAND);
  // Docks: the hinge between feet and boats.
  const dockSpots = [[29, 11], [32, 13], [29, 18], [32, 20], [29, 25], [32, 27],
    [13, 21], [13, 23], [19, 21], [19, 23], [23, 27], [26, 27], [35, 21], [35, 23],
    [36, 10], [28, 10], [10, 23], [16, 29], [21, 29]];
  for (const [x, y] of dockSpots) set(x, y, TILE.DOCK);
  // Harbor basin at Lantern Quay.
  for (let x = 9; x <= 21; x++) for (let y = 29; y <= 31; y++) set(x, y, TILE.CANAL);
  // Landmark plots clear their tile so the icon building stands proud.
  for (const lm of LANDMARKS) {
    const t = tiles[lm.y][lm.x];
    if (t.kind !== TILE.CANAL && t.kind !== TILE.BRIDGE) t.kind = TILE.BUILDING;
    t.landmark = lm.id;
    t.height = lm.kind === 'lighthouse' ? 9 : lm.kind === 'bell' || lm.kind === 'clock' ? 6 : 3;
  }
  // Twelve tide shells wait on low sand, collectible only while the tide is out.
  const shells = [];
  const shellSpots = [[4, 18], [7, 29], [13, 30], [26, 30], [38, 16], [41, 14],
    [3, 12], [20, 4], [33, 5], [44, 18], [5, 23], [39, 26]];
  shellSpots.forEach(([x, y], i) => shells.push({ id: i, x, y, taken: false }));
  return { tiles, shells, seed };
}

export function tileAt(town, x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= GRID_W || ty >= GRID_H) return null;
  return town.tiles[ty][tx];
}
