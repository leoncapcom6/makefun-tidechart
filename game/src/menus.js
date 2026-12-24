// Screens over the town: the title card, the Saltmarket task board with route
// choices, the ledger map with collections and task recap, and the Tideglass
// labels for the split low/high view. All of them render over the live town.

import { DISTRICTS, LANDMARKS } from './world.js';
import { suggestedTasks, taskCounts } from './tasks.js';
import { drawMinimap } from './hud.js';
import { VIEW_W, VIEW_H } from './render.js';

function bigPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(255,252,244,0.97)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#0b4a63'; ctx.lineWidth = 3; ctx.stroke();
}

export function drawTitleCard(ctx, state) {
  ctx.fillStyle = 'rgba(11,74,99,0.35)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  bigPanel(ctx, VIEW_W / 2 - 430, 150, 860, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0b4a63';
  ctx.font = '900 84px "Trebuchet MS", sans-serif';
  ctx.fillText('TIDECHART', VIEW_W / 2, 262);
  ctx.fillStyle = '#e4572e';
  ctx.font = 'italic 700 30px "Trebuchet MS", sans-serif';
  ctx.fillText('the tide redraws every road', VIEW_W / 2, 308);
  ctx.fillStyle = '#22303c';
  ctx.font = '600 21px "Trebuchet MS", sans-serif';
  const lines = [
    'One harbor town, five districts, and a tide that floods the alleys,',
    'drowns the stone bridges and turns streets into boat lanes.',
    'Walk it dry, boat it flooded, gondola the canal —',
    'finish 36 tasks before the water changes your route again.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 356 + i * 30));
  ctx.fillStyle = '#0b4a63';
  ctx.font = '900 23px "Trebuchet MS", sans-serif';
  ctx.fillText('5 DISTRICTS · 48 LANDMARKS · 36 TASKS · 24 TOWNSFOLK', VIEW_W / 2, 512);
  ctx.fillStyle = '#e4572e';
  ctx.font = '900 27px "Trebuchet MS", sans-serif';
  const pulse = 0.75 + Math.sin(state.time * 4) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillText('Press ENTER or click to start charting', VIEW_W / 2, 572);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export function drawTaskBoard(ctx, state) {
  bigPanel(ctx, VIEW_W - 520, 108, 492, 560);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0b4a63';
  ctx.font = '900 30px "Trebuchet MS", sans-serif';
  ctx.fillText('📋 SALTMARKET TASK BOARD', VIEW_W - 492, 152);
  ctx.fillStyle = '#5a6b76';
  ctx.font = '700 16px "Trebuchet MS", sans-serif';
  const counts = taskCounts(state.tasks);
  ctx.fillText(`${counts.done}/${counts.total} done · tide-timed tasks pay double`, VIEW_W - 492, 180);
  const offers = suggestedTasks(state.tasks, state.player, state.tide, 5);
  offers.forEach((task, i) => {
    const y = 206 + i * 82;
    ctx.fillStyle = i === 0 ? '#fff3cf' : '#ffffff';
    ctx.beginPath(); ctx.roundRect(VIEW_W - 492, y, 436, 72, 12); ctx.fill();
    ctx.strokeStyle = i === 0 ? '#e9a13b' : 'rgba(34,48,60,0.2)';
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#22303c';
    ctx.font = '800 18px "Trebuchet MS", sans-serif';
    ctx.fillText(`${i + 1}. ${task.title}`, VIEW_W - 476, y + 28, 404);
    ctx.fillStyle = '#5a6b76';
    ctx.font = '700 15px "Trebuchet MS", sans-serif';
    ctx.fillText(`${task.from.name} → ${task.to.name}`, VIEW_W - 476, y + 52);
    ctx.fillStyle = '#8a5a00';
    ctx.font = '900 17px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`🪙 ${task.reward}${task.tideTimed ? ' ⏳×2' : ''}`, VIEW_W - 72, y + 52);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#0b4a63';
  ctx.font = '800 17px "Trebuchet MS", sans-serif';
  ctx.fillText('Press 1–5 to accept · B to close', VIEW_W - 492, 648);
  // Route choices for the highlighted task, priced by the current tide.
  const first = offers[0];
  if (first) {
    ctx.fillStyle = '#e4572e';
    ctx.font = '900 17px "Trebuchet MS", sans-serif';
    const advice = state.tide.level >= 0.55
      ? `Route now: BOAT the flooded alleys to ${first.to.name}`
      : `Route now: WALK the dry bridges to ${first.to.name}`;
    ctx.fillText(advice, VIEW_W - 492, 624, 436);
  }
}

export function drawLedger(ctx, state) {
  ctx.fillStyle = 'rgba(11,74,99,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  bigPanel(ctx, 90, 96, VIEW_W - 180, VIEW_H - 190);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0b4a63';
  ctx.font = '900 34px "Trebuchet MS", sans-serif';
  ctx.fillText('🗺 THE TIDE LEDGER', 126, 148);
  ctx.fillStyle = '#5a6b76';
  ctx.font = '700 17px "Trebuchet MS", sans-serif';
  ctx.fillText('Every district charted, every errand remembered. M to close.', 126, 176);
  drawMinimap(ctx, state, 126, 226, 560, 372);
  // District legend with landmark counts.
  let ly = 226;
  ctx.font = '900 19px "Trebuchet MS", sans-serif';
  for (const d of DISTRICTS) {
    const found = LANDMARKS.filter((l) => l.district === d.id).length;
    ctx.fillStyle = d.color;
    ctx.beginPath(); ctx.arc(726, ly - 6, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22303c';
    ctx.fillText(d.name, 746, ly);
    ctx.fillStyle = '#5a6b76';
    ctx.font = '600 15px "Trebuchet MS", sans-serif';
    ctx.fillText(`${d.blurb} (${found} landmarks)`, 746, ly + 22, 400);
    ctx.font = '900 19px "Trebuchet MS", sans-serif';
    ly += 58;
  }
  // Collections and recap.
  const counts = taskCounts(state.tasks);
  const shells = state.town.shells.filter((s) => s.taken).length;
  ctx.fillStyle = '#0b4a63';
  ctx.font = '900 21px "Trebuchet MS", sans-serif';
  ctx.fillText(`★ Landmarks found ${state.landmarksFound}/48`, 726, ly + 16);
  ctx.fillText(`🐚 Tide shells ${shells}/12`, 726, ly + 48);
  ctx.fillText(`📋 Tasks done ${counts.done}/36`, 726, ly + 80);
  ctx.fillText(`🪙 Coins ${state.coins} · Score ${state.score.toLocaleString('en-US')}`, 726, ly + 112);
  // Progress bar.
  const progress = Math.round((counts.done / 36) * 100);
  ctx.fillStyle = 'rgba(34,48,60,0.15)';
  ctx.beginPath(); ctx.roundRect(126, VIEW_H - 152, VIEW_W - 252, 22, 11); ctx.fill();
  ctx.fillStyle = '#1d9e8f';
  ctx.beginPath(); ctx.roundRect(126, VIEW_H - 152, (VIEW_W - 252) * counts.done / 36, 22, 11); ctx.fill();
  ctx.fillStyle = '#22303c';
  ctx.font = '900 17px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`HARBOR MASTERED ${progress}% — ${counts.done} of 36 tasks`, VIEW_W / 2, VIEW_H - 136);
  ctx.textAlign = 'left';
}

export function drawTideglassLabels(ctx, state) {
  // Centre divider + phase labels for the split low/high render.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(VIEW_W / 2 - 3, 100, 6, VIEW_H - 138);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(VIEW_W / 2, VIEW_H / 2, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#3d2c00';
  ctx.font = '900 17px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VS', VIEW_W / 2, VIEW_H / 2 + 6);
  const label = (x, title, sub, color) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x - 230, 112, 460, 64, 14); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 30px "Trebuchet MS", sans-serif';
    ctx.fillText(title, x, 148);
    ctx.font = '700 16px "Trebuchet MS", sans-serif';
    ctx.fillText(sub, x, 170);
  };
  label(VIEW_W / 4, '☀ LOW TIDE', 'stone bridges dry · alleys walkable · shells out', 'rgba(29,158,143,0.95)');
  label(3 * VIEW_W / 4, '🌊 HIGH TIDE', 'bridges drowned · alleys are boat lanes', 'rgba(11,74,99,0.95)');
  ctx.fillStyle = 'rgba(34,48,60,0.92)';
  ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 340, VIEW_H - 92, 680, 42, 12); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px "Trebuchet MS", sans-serif';
  ctx.fillText('TIDEGLASS — same street, two tides. The tide redraws every road. G to close.',
    VIEW_W / 2, VIEW_H - 65);
  ctx.textAlign = 'left';
  void state;
}
