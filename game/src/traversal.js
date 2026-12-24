// Traversal: three ways across town — feet, boat and gondola — and the golden
// route that threads them together. The route search is mode-aware: it can walk
// to a dock, launch a boat, flood-ride an alley and land again, and it re-plans
// from scratch whenever the tide changes what "road" means.

import { GRID_W, GRID_H, TILE, GONDOLA_STATIONS } from './world.js';
import { footPassable, boatPassable } from './tide.js';

export const MODES = {
  foot: { name: 'ON FOOT', speed: 4.6 },
  boat: { name: 'BY BOAT', speed: 5.6 },
  gondola: { name: 'BY GONDOLA', speed: 6.4 },
};

function passableFor(tile, mode, level) {
  return mode === 'boat' ? boatPassable(tile, level) : footPassable(tile, level);
}

// A* over (tile, mode). Switching mode is only allowed on a dock (or on a
// flooded alley, where the water comes to you). Gondola hops between stations
// are single expensive-looking but fast edges along the canal.
export function planGoldenRoute(town, level, start, goal) {
  const key = (x, y, m) => `${x},${y},${m}`;
  const open = new Map();
  const cameFrom = new Map();
  const costSoFar = new Map();
  const startMode = start.mode === 'boat' ? 'boat' : 'foot';
  const startKey = key(start.x, start.y, startMode);
  open.set(startKey, { x: start.x, y: start.y, mode: startMode, f: 0 });
  costSoFar.set(startKey, 0);
  const heuristic = (x, y) => Math.abs(x - goal.x) + Math.abs(y - goal.y);
  let guard = 0;
  while (open.size && guard++ < 20000) {
    let bestKey = null, best = null;
    for (const [k, node] of open) if (!best || node.f < best.f) { best = node; bestKey = k; }
    open.delete(bestKey);
    if (Math.abs(best.x - goal.x) + Math.abs(best.y - goal.y) <= 1) {
      const path = [];
      let k = bestKey;
      while (k) { path.push(cameFrom.get(k)?.node ?? best); k = cameFrom.get(k)?.prev; }
      return path.reverse().map((n) => ({ x: n.x, y: n.y, mode: n.mode }));
    }
    const neighbours = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = best.x + dx, ny = best.y + dy;
      if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
      const tile = town.tiles[ny][nx];
      if (passableFor(tile, best.mode, level)) {
        neighbours.push({ x: nx, y: ny, mode: best.mode, cost: best.mode === 'boat' ? 0.85 : 1 });
      }
    }
    const here = town.tiles[best.y][best.x];
    const canSwitch = here.kind === TILE.DOCK || (here.kind === TILE.ALLEY && level >= 0.55);
    if (canSwitch) {
      const other = best.mode === 'foot' ? 'boat' : 'foot';
      if (passableFor(here, other, level)) {
        neighbours.push({ x: best.x, y: best.y, mode: other, cost: 1.6 });
      }
    }
    const station = GONDOLA_STATIONS.find((s) => Math.abs(s.x - best.x) + Math.abs(s.y - best.y) <= 1);
    if (station && best.mode === 'foot') {
      for (const s of GONDOLA_STATIONS) {
        if (s === station) continue;
        neighbours.push({ x: s.x, y: s.y, mode: 'foot', cost: 3 + Math.abs(s.x - best.x) * 0.2, gondola: true });
      }
    }
    for (const n of neighbours) {
      const nk = key(n.x, n.y, n.mode);
      const g = costSoFar.get(bestKey) + n.cost;
      if (costSoFar.has(nk) && costSoFar.get(nk) <= g) continue;
      costSoFar.set(nk, g);
      cameFrom.set(nk, { prev: bestKey, node: { x: n.x, y: n.y, mode: n.mode, gondola: !!n.gondola } });
      open.set(nk, { x: n.x, y: n.y, mode: n.mode, f: g + heuristic(n.x, n.y) });
    }
  }
  return [];
}

// Where the route changes mode, for the little boot / boat / gondola markers
// drawn along the golden line.
export function routeModeChanges(route) {
  const changes = [];
  for (let i = 1; i < route.length; i++) {
    if (route[i].mode !== route[i - 1].mode) {
      changes.push({ x: route[i].x, y: route[i].y, to: route[i].mode });
    }
  }
  return changes;
}

export function nearestDock(town, x, y) {
  let best = null, bestD = 1e9;
  for (let ty = 0; ty < GRID_H; ty++) for (let tx = 0; tx < GRID_W; tx++) {
    if (town.tiles[ty][tx].kind !== TILE.DOCK) continue;
    const d = Math.abs(tx - x) + Math.abs(ty - y);
    if (d < bestD) { bestD = d; best = { x: tx, y: ty }; }
  }
  return best;
}

// Move the player smoothly, sliding along walls, and let the tide itself change
// your mode: if your street floods under you, you are suddenly in your boat; if
// the alley drains under your boat, you step out onto wet stone.
export function movePlayer(player, town, level, input, dt) {
  const speed = MODES[player.mode].speed * (input.run ? 1.45 : 1);
  let vx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let vy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  // Screen-space keys on an isometric map: rotate input into tile space.
  const tx = (vx + vy) * 0.7071, ty = (vy - vx) * 0.7071;
  const len = Math.hypot(tx, ty) || 1;
  const stepX = (tx / len) * speed * dt * (vx || vy ? 1 : 0);
  const stepY = (ty / len) * speed * dt * (vx || vy ? 1 : 0);
  const tryMove = (nx, ny) => {
    const tile = town.tiles[Math.floor(ny)]?.[Math.floor(nx)];
    if (tile && passableFor(tile, player.mode, level)) { player.x = nx; player.y = ny; return true; }
    return false;
  };
  if (stepX || stepY) {
    player.facing = Math.atan2(stepY, stepX);
    player.moving = true;
    if (!tryMove(player.x + stepX, player.y + stepY)) {
      tryMove(player.x + stepX, player.y);
      tryMove(player.x, player.y + stepY);
    }
  } else player.moving = false;

  const here = town.tiles[Math.floor(player.y)]?.[Math.floor(player.x)];
  if (here) {
    if (player.mode === 'foot' && here.kind === TILE.ALLEY && level >= 0.55) {
      player.mode = 'boat';
      player.modeNote = 'The alley flooded — you are boating now.';
    } else if (player.mode === 'boat' && here.kind === TILE.ALLEY && level < 0.55) {
      player.mode = 'foot';
      player.modeNote = 'The alley drained — back on foot.';
    }
  }
  return player;
}

// Press E at a dock to launch or land; at a gondola station to ride the canal.
export function interactTraversal(player, town, level) {
  const px = Math.floor(player.x), py = Math.floor(player.y);
  const station = GONDOLA_STATIONS.find((s) => Math.abs(s.x - px) + Math.abs(s.y - py) <= 1);
  if (station && player.mode === 'foot') {
    const idx = GONDOLA_STATIONS.indexOf(station);
    const dest = GONDOLA_STATIONS[(idx + 1) % GONDOLA_STATIONS.length];
    return { type: 'gondola', from: station, to: dest };
  }
  const near = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
    .map(([dx, dy]) => town.tiles[py + dy]?.[px + dx]).filter(Boolean);
  if (near.some((t) => t.kind === TILE.DOCK)) {
    player.mode = player.mode === 'foot' ? 'boat' : 'foot';
    return { type: 'mode', mode: player.mode };
  }
  return null;
}
