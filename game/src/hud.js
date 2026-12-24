// Heads-up display: the tide phase and countdown are deliberately huge (the
// tide IS the game), the task banner names the current job, the minimap mirrors
// the real town tile for tile, and a permanent census strip along the bottom
// states the world's scale in one line.

import { GRID_W, GRID_H, TILE, LANDMARKS, districtById } from './world.js';
import { harborClockText, tideTravelSummary } from './tide.js';
import { taskBannerText, taskCounts } from './tasks.js';
import { MODES } from './traversal.js';
import { VIEW_W, VIEW_H } from './render.js';

function panel(ctx, x, y, w, h, fill = 'rgba(255,252,244,0.93)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(34,48,60,0.25)'; ctx.lineWidth = 2; ctx.stroke();
}

export function drawTopHud(ctx, state) {
  const { tide } = state;
  panel(ctx, 14, 12, 430, 86);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0b4a63';
  ctx.font = '900 34px "Trebuchet MS", sans-serif';
  ctx.fillText('TIDECHART', 30, 50);
  ctx.fillStyle = '#e4572e';
  ctx.font = '700 16px "Trebuchet MS", sans-serif';
  ctx.fillText('the tide redraws every road', 30, 76);
  ctx.fillStyle = '#22303c';
  ctx.font = '900 25px "Trebuchet MS", sans-serif';
  ctx.fillText(harborClockText(tide), 330, 50);
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#5a6b76';
  ctx.fillText('HARBOR TIME', 330, 74);

  // The tide panel: phase name, countdown to the next phase, level gauge.
  panel(ctx, 458, 12, 420, 86, 'rgba(11,74,99,0.94)');
  ctx.fillStyle = '#a8e6f0';
  ctx.font = '800 15px "Trebuchet MS", sans-serif';
  ctx.fillText('🌊 TIDE', 478, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px "Trebuchet MS", sans-serif';
  ctx.fillText(tide.phase.name, 478, 74);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 36px "Trebuchet MS", sans-serif';
  ctx.fillText(tide.countdownText(), 858, 62);
  ctx.fillStyle = '#a8e6f0';
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillText(`until ${tide.nextPhase.name}`, 858, 84);
  ctx.textAlign = 'left';
  // Level gauge.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.roundRect(478, 84, 220, 8, 4); ctx.fill();
  ctx.fillStyle = '#35b6cf';
  ctx.beginPath(); ctx.roundRect(478, 84, 220 * tide.level, 8, 4); ctx.fill();

  // Score panel: six-digit score, coins, progress.
  panel(ctx, 892, 12, 374, 86);
  ctx.fillStyle = '#8a5a00';
  ctx.font = '800 14px "Trebuchet MS", sans-serif';
  ctx.fillText('SCORE', 912, 38);
  ctx.fillStyle = '#22303c';
  ctx.font = '900 36px "Trebuchet MS", sans-serif';
  ctx.fillText(state.score.toLocaleString('en-US'), 912, 76);
  const counts = taskCounts(state.tasks);
  ctx.font = '800 17px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#0b4a63';
  ctx.fillText(`🪙 ${state.coins}`, 1090, 42);
  ctx.fillText(`📋 ${counts.done}/${counts.total} tasks`, 1090, 66);
  ctx.fillText(`★ ${state.landmarksFound}/${LANDMARKS.length} landmarks`, 1090, 90);
}

export function drawTaskBanner(ctx, state) {
  const text = taskBannerText(state.activeTask, state.tide);
  ctx.font = '900 21px "Trebuchet MS", sans-serif';
  const w = Math.min(940, ctx.measureText(text).width + 92);
  panel(ctx, 14, 108, w, 46, 'rgba(255,210,63,0.96)');
  ctx.fillStyle = '#8a5a00';
  ctx.font = '900 24px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('★', 30, 139);
  ctx.fillStyle = '#3d2c00';
  ctx.font = '900 20px "Trebuchet MS", sans-serif';
  ctx.fillText(text, 62, 138, w - 76);
  // Travel mode + what the tide is doing to the roads, under the banner.
  ctx.font = '800 16px "Trebuchet MS", sans-serif';
  const modeText = `${MODES[state.player.mode].name} · ${tideTravelSummary(state.tide.level)}`;
  const mw = ctx.measureText(modeText).width + 36;
  panel(ctx, 14, 162, mw, 34, 'rgba(255,252,244,0.88)');
  ctx.fillStyle = '#0b4a63';
  ctx.fillText(modeText, 32, 185);
}

export function drawCensusStrip(ctx, state) {
  const shells = state.town.shells.filter((s) => s.taken).length;
  const text = '5 DISTRICTS · 48 LANDMARKS · 36 TASKS · 24 TOWNSFOLK · FOOT / BOAT / GONDOLA'
    + ` · 12 TIDE SHELLS (${shells} FOUND) · 4 TIDE PHASES`;
  ctx.fillStyle = 'rgba(11,74,99,0.95)';
  ctx.fillRect(0, VIEW_H - 38, VIEW_W, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 19px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_W / 2, VIEW_H - 13);
  ctx.textAlign = 'left';
}

export function drawToast(ctx, state) {
  if (!state.toast || state.time > state.toast.until) return;
  ctx.font = '800 20px "Trebuchet MS", sans-serif';
  const w = ctx.measureText(state.toast.text).width + 48;
  panel(ctx, VIEW_W / 2 - w / 2, VIEW_H - 118, w, 48, 'rgba(34,48,60,0.94)');
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(state.toast.text, VIEW_W / 2, VIEW_H - 88);
  ctx.textAlign = 'left';
}

// The minimap is the real tile grid in miniature: district colours, canals,
// flooded alleys in blue, the golden route, the player arrow and the lighthouse
// star — it must match the world or it teaches the wrong town.
export function drawMinimap(ctx, state, x = VIEW_W - 252, y = 178, w = 238, h = 176) {
  panel(ctx, x - 8, y - 30, w + 16, h + 40);
  ctx.fillStyle = '#0b4a63';
  ctx.font = '900 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🗺 HARBOR CHART', x, y - 10);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e4572e';
  ctx.fillText(state.tide.phase.name, x + w, y - 10);
  ctx.textAlign = 'left';
  const tw = w / GRID_W, th = h / GRID_H;
  for (let ty = 0; ty < GRID_H; ty++) {
    for (let tx = 0; tx < GRID_W; tx++) {
      const tile = state.town.tiles[ty][tx];
      let color;
      if (tile.kind === TILE.SEA) color = '#2ea6c8';
      else if (tile.kind === TILE.CANAL) color = '#35b6cf';
      else if (tile.kind === TILE.ALLEY && state.tide.level >= 0.55) color = '#35b6cf';
      else if (tile.kind === TILE.BRIDGE) color = state.tide.level >= 0.45 ? '#35b6cf' : '#cbb9a0';
      else if (tile.kind === TILE.BUILDING) color = districtById(tile.district).color;
      else if (tile.kind === TILE.GRASS) color = '#8fce6e';
      else if (tile.kind === TILE.SAND) color = '#f4e2ac';
      else color = '#efe3c2';
      ctx.fillStyle = color;
      ctx.fillRect(x + tx * tw, y + ty * th, tw + 0.6, th + 0.6);
    }
  }
  if (state.route && state.route.length > 1) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    state.route.forEach((n, i) => {
      const px = x + (n.x + 0.5) * tw, py = y + (n.y + 0.5) * th;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    });
    ctx.stroke();
  }
  const light = LANDMARKS[0];
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 17px "Trebuchet MS", sans-serif';
  ctx.fillText('★', x + light.x * tw - 5, y + light.y * th + 6);
  const px = x + state.player.x * tw, py = y + state.player.y * th;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(px, py, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(34,48,60,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

export function drawControlsHint(ctx) {
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  const text = 'WASD move · E interact · G Tideglass · M ledger · B task board · drag pan · wheel zoom';
  const w = ctx.measureText(text).width + 32;
  panel(ctx, 14, VIEW_H - 84, w, 34, 'rgba(255,252,244,0.82)');
  ctx.fillStyle = '#33505e';
  ctx.textAlign = 'left';
  ctx.fillText(text, 30, VIEW_H - 62);
}
