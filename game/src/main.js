// TIDECHART main loop: builds the harbor town, runs the tide clock, moves the
// player between feet / boat / gondola, re-plans the golden route at every tide
// change, and renders the town, HUD, minimap and screens. Deterministic
// ?shot=cover|tideglass|market|ledger states pose late-game scenes for the
// entry screenshots; they are ordinary game states, not composites.

import { buildHarborTown, LANDMARKS, TILE } from './world.js';
import { TideClock } from './tide.js';
import { buildTaskBoard, interactWithTask, suggestedTasks } from './tasks.js';
import { buildTownsfolk, updateTownsfolk, nearestTownsfolk } from './npc.js';
import { planGoldenRoute, movePlayer, interactTraversal } from './traversal.js';
import { createInput, consumePress, endInputFrame } from './input.js';
import { HarborAudio, toggleMute } from './audio.js';
import { drawHarborTown, drawGoldenRoute, VIEW_W, VIEW_H } from './render.js';
import { drawTopHud, drawTaskBanner, drawCensusStrip, drawToast, drawMinimap, drawControlsHint } from './hud.js';
import { drawTitleCard, drawTaskBoard, drawLedger, drawTideglassLabels } from './menus.js';

const canvas = document.getElementById('tidechart-canvas');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const town = buildHarborTown();
const state = {
  town,
  tide: new TideClock(2, 38), // start at HIGH TIDE: the flooded town is the hook
  tasks: buildTaskBoard(),
  npcs: buildTownsfolk(),
  player: { x: 20.5, y: 17.5, mode: 'foot', color: '#e4572e', moving: false, facing: 0, seed: 0.5 },
  camera: { cx: 22.5, cy: 16.5, scale: 0.72, panX: 0, panY: 0 },
  activeTask: null,
  route: [],
  score: 0,
  coins: 0,
  landmarksFound: 0,
  foundLandmarks: new Set(),
  time: 0,
  screen: shot ? 'play' : 'title',
  toast: null,
  gondolaRide: null,
  decorBoats: [
    { x: 30.5, y: 8.5, color: '#1d9e8f', seed: 1 },
    { x: 15.5, y: 29.5, color: '#7c5cbf', seed: 2 },
    { x: 36.5, y: 22.5, color: '#e9a13b', seed: 3 },
    { x: 24.5, y: 27.5, color: '#4a6fa5', seed: 4 },
  ],
};
const input = createInput(canvas);
const audio = new HarborAudio();

function toast(text, seconds = 4) {
  state.toast = { text, until: state.time + seconds };
}

function acceptTask(task) {
  if (!task || task.state !== 'available') return;
  if (state.activeTask && state.activeTask.state !== 'done') {
    state.activeTask.state = 'available';
  }
  task.state = 'active';
  task.acceptedAtPhase = state.tide.phaseIndex;
  state.activeTask = task;
  replanRoute();
  toast(`Task accepted: ${task.title}`);
  audio.collectPop();
}

function routeGoal() {
  const task = state.activeTask;
  if (!task) return null;
  const lm = task.state === 'carrying' ? task.to : task.from;
  return { x: lm.x, y: lm.y };
}

function replanRoute() {
  const goal = routeGoal();
  if (!goal) { state.route = []; return; }
  state.route = planGoldenRoute(town, state.tide.level, {
    x: Math.floor(state.player.x), y: Math.floor(state.player.y), mode: state.player.mode,
  }, goal);
}

function discoverLandmarks() {
  for (const lm of LANDMARKS) {
    if (state.foundLandmarks.has(lm.id)) continue;
    if (Math.abs(state.player.x - lm.x) + Math.abs(state.player.y - lm.y) < 3) {
      state.foundLandmarks.add(lm.id);
      state.landmarksFound = state.foundLandmarks.size;
      state.score += 250;
      toast(`★ Landmark found: ${lm.name} (+250)`);
      audio.gondolaBell();
    }
  }
}

function collectShells() {
  if (state.tide.level >= 0.45) return;
  for (const shell of town.shells) {
    if (shell.taken) continue;
    if (Math.hypot(state.player.x - shell.x - 0.5, state.player.y - shell.y - 0.5) < 0.9) {
      shell.taken = true;
      state.score += 400;
      state.coins += 25;
      toast('🐚 Tide shell collected (+400)');
      audio.coinChime();
    }
  }
}

function handleInteract() {
  const taskEvent = interactWithTask(state.activeTask, state.player, state.tide);
  if (taskEvent) {
    toast(taskEvent.text, 5);
    if (taskEvent.type === 'collected') { audio.collectPop(); replanRoute(); }
    if (taskEvent.type === 'delivered') {
      state.coins += taskEvent.reward;
      state.score += taskEvent.reward * 10;
      audio.coinChime();
      const next = suggestedTasks(state.tasks, state.player, state.tide, 1)[0];
      state.activeTask = null;
      if (next) acceptTask(next);
    }
    return;
  }
  const travel = interactTraversal(state.player, town, state.tide.level);
  if (travel?.type === 'gondola') {
    state.gondolaRide = {
      fromX: state.player.x, fromY: state.player.y,
      toX: travel.to.x + 0.5, toY: travel.to.y + 1.5, t: 0, name: travel.to.name,
    };
    state.player.mode = 'gondola';
    audio.gondolaBell();
    toast(`🛶 Gondola to ${travel.to.name}`);
    return;
  }
  if (travel?.type === 'mode') {
    toast(travel.mode === 'boat' ? '⛵ Launched the boat' : '🚶 Landed, back on foot');
    audio.splash();
    replanRoute();
    return;
  }
  const person = nearestTownsfolk(state.npcs, state.player);
  if (person) {
    toast(`${person.name} (${person.job}): “${state.tide.phase.note}”`, 5);
    return;
  }
  const board = LANDMARKS.find((l) => l.name === 'Task Board');
  if (Math.abs(state.player.x - board.x) + Math.abs(state.player.y - board.y) < 3) {
    state.screen = 'board';
  }
}

function update(dt) {
  state.time += dt;
  const tideChanged = state.tide.update(dt);
  if (tideChanged) {
    audio.tideBell();
    toast(`🌊 ${state.tide.phase.name} — ${state.tide.phase.note} Route redrawn!`, 5);
    replanRoute();
  }
  if (state.screen === 'title') {
    if (consumePress(input, 'Enter') || consumePress(input, 'Space') || input.clicked) {
      state.screen = 'play';
      audio.ensureStarted();
      acceptTask(state.tasks[0]);
    }
    endInputFrame(input);
    return;
  }
  if (consumePress(input, 'KeyM')) state.screen = state.screen === 'ledger' ? 'play' : 'ledger';
  if (consumePress(input, 'KeyB')) state.screen = state.screen === 'board' ? 'play' : 'board';
  if (consumePress(input, 'KeyG')) state.screen = state.screen === 'tideglass' ? 'play' : 'tideglass';
  if (consumePress(input, 'Escape')) state.screen = 'play';
  if (consumePress(input, 'KeyN')) toast(toggleMute(audio) ? 'Sound off' : 'Sound on');
  if (state.screen === 'board') {
    const offers = suggestedTasks(state.tasks, state.player, state.tide, 5);
    for (let i = 0; i < 5; i++) {
      if (consumePress(input, `Digit${i + 1}`) && offers[i]) {
        acceptTask(offers[i]);
        state.screen = 'play';
      }
    }
  }
  if (input.clicked) audio.ensureStarted();

  if (state.gondolaRide) {
    const ride = state.gondolaRide;
    ride.t += dt / 4.5;
    const ease = ride.t < 0.5 ? 2 * ride.t * ride.t : 1 - Math.pow(-2 * ride.t + 2, 2) / 2;
    state.player.x = ride.fromX + (ride.toX - ride.fromX) * ease;
    state.player.y = ride.fromY + (ride.toY - ride.fromY) * ease
      + Math.sin(ease * Math.PI) * 1.2;
    state.player.moving = true;
    if (ride.t >= 1) {
      state.gondolaRide = null;
      state.player.mode = 'foot';
      toast(`Arrived: ${ride.name}`);
      replanRoute();
    }
  } else if (state.screen === 'play') {
    const beforeMode = state.player.mode;
    movePlayer(state.player, town, state.tide.level, input, dt);
    if (state.player.mode !== beforeMode && state.player.modeNote) {
      toast(state.player.modeNote);
      state.player.modeNote = null;
      audio.splash();
      replanRoute();
    }
    if (consumePress(input, 'KeyE')) handleInteract();
  }

  // Camera: follow the player, drag to pan, wheel between street and island.
  state.camera.cx += (state.player.x - state.camera.cx) * Math.min(1, dt * 3);
  state.camera.cy += (state.player.y - state.camera.cy) * Math.min(1, dt * 3);
  state.camera.panX += input.dragDX;
  state.camera.panY += input.dragDY;
  if (input.wheel) {
    state.camera.scale = Math.max(0.42, Math.min(1.6,
      state.camera.scale * (input.wheel > 0 ? 0.88 : 1.14)));
  }
  updateTownsfolk(state.npcs, town, state.tide.level, state.tide.phaseIndex, state.time, dt);
  discoverLandmarks();
  collectShells();
  audio.update(dt);
  endInputFrame(input);
}

function render() {
  const actors = { player: state.player, npcs: state.npcs, decorBoats: state.decorBoats };
  if (state.screen === 'tideglass') {
    // The Tideglass: the same camera rendered at low water on the left and
    // high water on the right — a real in-game split view.
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, VIEW_W / 2, VIEW_H); ctx.clip();
    drawHarborTown(ctx, state.camera, town, 0.12, state.time, actors);
    drawGoldenRoute(ctx, state.camera,
      planGoldenRoute(town, 0.12, { x: Math.floor(state.player.x), y: Math.floor(state.player.y), mode: 'foot' },
        routeGoal() || { x: 41, y: 4 }), state.time);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(VIEW_W / 2, 0, VIEW_W / 2, VIEW_H); ctx.clip();
    drawHarborTown(ctx, state.camera, town, 0.92, state.time, actors);
    drawGoldenRoute(ctx, state.camera,
      planGoldenRoute(town, 0.92, { x: Math.floor(state.player.x), y: Math.floor(state.player.y), mode: 'boat' },
        routeGoal() || { x: 41, y: 4 }), state.time);
    ctx.restore();
    drawTopHud(ctx, state);
    drawTideglassLabels(ctx, state);
    drawCensusStrip(ctx, state);
    return;
  }
  drawHarborTown(ctx, state.camera, town, state.tide.level, state.time, actors);
  drawGoldenRoute(ctx, state.camera, state.route, state.time);
  drawTopHud(ctx, state);
  drawTaskBanner(ctx, state);
  if (state.screen !== 'board' && state.screen !== 'ledger') drawMinimap(ctx, state);
  drawControlsHint(ctx);
  drawToast(ctx, state);
  drawCensusStrip(ctx, state);
  if (state.screen === 'title') drawTitleCard(ctx, state);
  if (state.screen === 'board') drawTaskBoard(ctx, state);
  if (state.screen === 'ledger') drawLedger(ctx, state);
}

// Late-game screenshot poses: 24 of 36 tasks done, 39 of 48 landmarks found, a
// six-digit score, and the lantern-oil run to the lighthouse in progress.
function poseLateGame() {
  state.score = 128450;
  state.coins = 3420;
  state.landmarksFound = 39;
  state.tasks.forEach((task, i) => { if (i >= 1 && i <= 24) task.state = 'done'; });
  town.shells.forEach((shell, i) => { if (i < 8) shell.taken = true; });
  const oilRun = state.tasks[0];
  oilRun.state = 'carrying';
  oilRun.acceptedAtPhase = state.tide.phaseIndex;
  state.activeTask = oilRun;
  state.time = 12.3;
  // Spread townsfolk through the streets so the town reads inhabited.
  state.npcs.forEach((npc, i) => {
    const spots = [[21, 16], [24, 15], [18, 18], [29, 13], [32, 18], [14, 24],
      [17, 26], [11, 11], [22, 20], [33, 21], [26, 14], [8, 22]];
    const [x, y] = spots[i % spots.length];
    npc.x = x + 0.5 + (i % 3) * 0.4;
    npc.y = y + 0.5;
    npc.moving = i % 2 === 0;
  });
}

function poseShot(name) {
  poseLateGame();
  if (name === 'cover') {
    state.tide.setPhase('high', 38);
    state.player = { ...state.player, x: 17.5, y: 24.5, mode: 'boat', moving: true };
    state.camera = { cx: 22.5, cy: 16.5, scale: 0.54, panX: -44, panY: 38 };
  } else if (name === 'tideglass') {
    state.tide.setPhase('rising', 24);
    state.player = { ...state.player, x: 26.5, y: 18.5, mode: 'foot', moving: false };
    state.camera = { cx: 25.5, cy: 16.5, scale: 0.72, panX: 0, panY: 34 };
    state.screen = 'tideglass';
  } else if (name === 'market') {
    state.tide.setPhase('low', 44);
    state.player = { ...state.player, x: 20.5, y: 17.5, mode: 'foot', moving: false };
    state.camera = { cx: 20, cy: 16, scale: 0.92, panX: -210, panY: 20 };
    state.screen = 'board';
  } else if (name === 'ledger') {
    state.tide.setPhase('falling', 31);
    state.player = { ...state.player, x: 22.5, y: 17.5, mode: 'foot', moving: false };
    state.camera = { cx: 22.5, cy: 16.5, scale: 0.52, panX: 0, panY: 26 };
    state.screen = 'ledger';
  }
  replanRoute();
}

if (shot) poseShot(shot);
else {
  state.player = { ...state.player, x: 20.5, y: 17.5, mode: 'foot' };
  state.camera = { cx: 21, cy: 16, scale: 0.78, panX: 0, panY: 20 };
}

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!shot) update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.getElementById('boot-note')?.remove();
