// 24 townsfolk with names, jobs, home and work landmarks, and a daily schedule.
// They walk the dry streets, pause to chat, and complain about the tide — the
// town feels lived in because its people also have to re-route twice a day.

import { LANDMARKS, TILE } from './world.js';
import { footPassable } from './tide.js';

const PEOPLE = [
  ['Mira', 'lighthouse keeper', 'Keeper Cottage', 'Great Lighthouse', '#e4572e'],
  ['Tomas', 'gondolier', 'East Gondola Dock', 'Grand Canal Station', '#1d9e8f'],
  ['Priya', 'spice merchant', 'Spice Arcade', 'Saltmarket Hall', '#c75146'],
  ['Old Fen', 'net mender', 'Net Loft', 'Fish Market', '#4a6fa5'],
  ['Sana', 'mapmaker', 'Mapmaker Studio', 'Ink and Chart Shop', '#7c5cbf'],
  ['Bram', 'bell ringer', 'Bell Tower', 'Chapel of Tides', '#8661c1'],
  ['Lena', 'baker', 'Baker Row', 'Tea House', '#d96c47'],
  ['Yusuf', 'pearl diver', 'Tide Pool', 'Pearl Exchange', '#177e70'],
  ['Clara', 'clock keeper', 'Clock House', 'Old Library', '#5e4b8b'],
  ['Dario', 'boatwright', 'Boatwright Yard', 'Harbor Crane', '#b5651d'],
  ['Ines', 'glass blower', 'Glass Blowers', 'Canal Theatre', '#2a9d8f'],
  ['Mateo', 'salt farmer', 'Salt Pans', 'Cheese Vault', '#a63d40'],
  ['Aiko', 'tea host', 'Tea House', 'Water Garden', '#8f4b6e'],
  ['Ruben', 'copper smith', 'Copper Smithy', 'Fog Bell', '#c75146'],
  ['Nora', 'librarian', 'Old Library', 'Astronomer Dome', '#4a6fa5'],
  ['Elio', 'lantern lighter', 'Lantern Store', 'Lantern Quay Arch', '#e9a13b'],
  ['Freya', 'gull watcher', 'Gull Roost', 'Wreck Lookout', '#e4572e'],
  ['Omar', 'customs officer', 'Customs House', 'Auction Steps', '#14707e'],
  ['Tessa', 'rope maker', 'Rope Walk', 'Sail Loft', '#1d9e8f'],
  ['Hugo', 'cheese keeper', 'Cheese Vault', 'Fountain of Coins', '#d1603d'],
  ['Mina', 'herb gardener', 'Herb Terraces', 'Hill Garden', '#5a9367'],
  ['Silas', 'signal keeper', 'Signal Mast', 'Tide Gauge Steps', '#b84a5e'],
  ['Ana', 'theatre director', 'Canal Theatre', 'Mosaic Bridge', '#8661c1'],
  ['Jonas', 'fishmonger', 'Fish Market', 'Smokery', '#177e70'],
];

const TIDE_LINES = [
  'Bridges are dry — lovely walking weather.',
  'Mind the alleys, they are turning into canals.',
  'High tide! Gondola or nothing, friend.',
  'The water is giving the streets back.',
];

export function buildTownsfolk() {
  return PEOPLE.map(([name, job, homeName, workName, color], i) => {
    const home = LANDMARKS.find((l) => l.name === homeName);
    const work = LANDMARKS.find((l) => l.name === workName);
    return {
      id: i, name, job, home, work, color,
      x: home.x + 1.5, y: home.y + 0.5,
      target: { x: work.x + 0.5, y: work.y + 1.5 },
      pause: (i * 1.7) % 6, speed: 1.1 + (i % 5) * 0.16,
      bubble: '', bubbleUntil: 0, seed: i * 0.37,
    };
  });
}

// Walk each townsfolk toward their current schedule target, sliding around
// buildings and never stepping into a flooded alley. On arrival they pause,
// swap home/work, and sometimes say something about the tide.
export function updateTownsfolk(people, town, level, phaseIndex, time, dt) {
  for (const p of people) {
    if (p.pause > 0) { p.pause -= dt; continue; }
    const dx = p.target.x - p.x, dy = p.target.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.4) {
      const goingHome = p.target.x === p.work.x + 0.5;
      p.target = goingHome
        ? { x: p.home.x + 1.5, y: p.home.y + 0.5 }
        : { x: p.work.x + 0.5, y: p.work.y + 1.5 };
      p.pause = 3 + (p.seed * 7) % 5;
      if ((p.id + phaseIndex) % 3 === 0) {
        p.bubble = TIDE_LINES[phaseIndex];
        p.bubbleUntil = time + 4;
      }
      continue;
    }
    const step = p.speed * dt;
    const nx = p.x + (dx / dist) * step, ny = p.y + (dy / dist) * step;
    const tile = town.tiles[Math.floor(ny)]?.[Math.floor(nx)];
    if (tile && footPassable(tile, level) && tile.kind !== TILE.CANAL) {
      p.x = nx; p.y = ny;
    } else {
      // Sidestep along the street instead of walking through a wall.
      const side = town.tiles[Math.floor(p.y + (dx / dist) * step)]?.[Math.floor(p.x)];
      if (side && footPassable(side, level)) p.y += (dx / dist) * step;
      else p.pause = 0.6;
    }
  }
}

export function nearestTownsfolk(people, player) {
  let best = null, bestD = 2.4;
  for (const p of people) {
    const d = Math.hypot(p.x - player.x, p.y - player.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
