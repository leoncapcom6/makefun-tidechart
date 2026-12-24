// The tide engine: four phases, one water level, and the passability rules that
// redraw every road in town. LOW opens the stone bridges and the alleys; HIGH
// drowns both and turns the alleys into boat lanes. The golden route is
// recomputed at every phase change, so the player watches the town re-route.

import { TILE } from './world.js';

export const TIDE_PHASES = [
  { id: 'low', name: 'LOW TIDE', level: 0.12, seconds: 50,
    note: 'Stone bridges and alleys are dry. Walk anywhere.' },
  { id: 'rising', name: 'RISING TIDE', level: 0.52, seconds: 40,
    note: 'Alleys are flooding. Boats are getting faster than feet.' },
  { id: 'high', name: 'HIGH TIDE', level: 0.92, seconds: 50,
    note: 'Bridges drowned, alleys are canals. Take a boat or a gondola.' },
  { id: 'falling', name: 'FALLING TIDE', level: 0.5, seconds: 40,
    note: 'The water is giving the streets back.' },
];

export class TideClock {
  constructor(phaseIndex = 0, secondsLeft = null) {
    this.phaseIndex = phaseIndex;
    this.secondsLeft = secondsLeft ?? TIDE_PHASES[phaseIndex].seconds;
    this.level = TIDE_PHASES[phaseIndex].level;
    this.justChanged = false;
  }

  get phase() { return TIDE_PHASES[this.phaseIndex]; }
  get nextPhase() { return TIDE_PHASES[(this.phaseIndex + 1) % TIDE_PHASES.length]; }

  // Advance time; the level eases toward the phase target so alleys visibly
  // fill and drain instead of snapping.
  update(dt) {
    this.justChanged = false;
    this.secondsLeft -= dt;
    if (this.secondsLeft <= 0) {
      this.phaseIndex = (this.phaseIndex + 1) % TIDE_PHASES.length;
      this.secondsLeft = TIDE_PHASES[this.phaseIndex].seconds;
      this.justChanged = true;
    }
    const target = this.phase.level;
    const ease = Math.min(1, dt * 0.25);
    this.level += (target - this.level) * ease;
    return this.justChanged;
  }

  setPhase(id, secondsLeft = null) {
    const i = TIDE_PHASES.findIndex((p) => p.id === id);
    if (i >= 0) {
      this.phaseIndex = i;
      this.level = TIDE_PHASES[i].level;
      this.secondsLeft = secondsLeft ?? TIDE_PHASES[i].seconds;
    }
  }

  countdownText() {
    const s = Math.max(0, Math.ceil(this.secondsLeft));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
}

// Can feet stand here at this water level? Can a boat float here?
export function footPassable(tile, level) {
  if (!tile) return false;
  switch (tile.kind) {
    case TILE.STREET: case TILE.PLAZA: case TILE.GRASS: case TILE.SAND:
    case TILE.DOCK: case TILE.STAIRS:
      return true;
    case TILE.ALLEY: return level < 0.55;
    case TILE.BRIDGE: return level < 0.45;
    default: return false;
  }
}

export function boatPassable(tile, level) {
  if (!tile) return false;
  switch (tile.kind) {
    case TILE.SEA: case TILE.CANAL: case TILE.DOCK:
      return true;
    case TILE.ALLEY: return level >= 0.55;
    case TILE.BRIDGE: return level >= 0.45;
    default: return false;
  }
}

export function tileFlooded(tile, level) {
  return (tile.kind === TILE.ALLEY && level >= 0.55)
    || (tile.kind === TILE.BRIDGE && level >= 0.45);
}

// A plain-language summary of what the current phase does to travel, shown in
// the HUD and on the Tideglass split view.
export function tideTravelSummary(level) {
  if (level < 0.45) return 'Bridges dry · alleys walkable · boats on canals only';
  if (level < 0.55) return 'Bridges drowning · alleys still walkable';
  if (level < 0.8) return 'Alleys are boat lanes · bridges under water';
  return 'Full flood: boat the alleys, gondola the canal, feet on high streets';
}

// Minutes of daylight flavour for the HUD clock: the harbor day runs 06:00 to
// 20:00 across one full tide cycle.
export function harborClockText(tide) {
  const cycle = TIDE_PHASES.reduce((a, p) => a + p.seconds, 0);
  const done = TIDE_PHASES.slice(0, tide.phaseIndex).reduce((a, p) => a + p.seconds, 0)
    + (tide.phase.seconds - tide.secondsLeft);
  const mins = 6 * 60 + (done / cycle) * 14 * 60;
  const hh = Math.floor(mins / 60), mm = Math.floor(mins % 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
