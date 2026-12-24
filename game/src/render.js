// Isometric renderer for the harbor town: bright sea, extruded district-coloured
// buildings, flooded alleys that turn to canals, a giant striped lighthouse with
// a sweeping beam, market stalls, lamps, trees, boats and the golden route.
// Everything is drawn with canvas paths — no images, no libraries.

import { GRID_W, GRID_H, TILE, LANDMARKS, districtById } from './world.js';
import { tileFlooded } from './tide.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

export function project(camera, x, y, z = 0) {
  const s = camera.scale;
  return {
    x: VIEW_W / 2 + ((x - y) - (camera.cx - camera.cy)) * 32 * s + camera.panX,
    y: VIEW_H / 2 + ((x + y) - (camera.cx + camera.cy)) * 16 * s - z * s + camera.panY,
  };
}

function diamond(ctx, cx, cy, w, h) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount), g = clamp(((n >> 8) & 255) + amount), b = clamp((n & 255) + amount);
  return `rgb(${r},${g},${b})`;
}

const GROUND_COLORS = {
  [TILE.STREET]: '#e8dcc0', [TILE.ALLEY]: '#d9c9a8', [TILE.PLAZA]: '#f0dfba',
  [TILE.GRASS]: '#8fce6e', [TILE.SAND]: '#f4e2ac', [TILE.DOCK]: '#b07a4a',
  [TILE.BRIDGE]: '#cbb9a0', [TILE.ROCK]: '#9aa5ad', [TILE.STAIRS]: '#d8cbb2',
};

export function drawSkyAndSea(ctx, time, level) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#6fcbe8');
  sky.addColorStop(0.45, '#a8e6f0');
  sky.addColorStop(1, '#d8f6f2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun with a warm halo, top-left.
  const sun = ctx.createRadialGradient(150, 105, 8, 150, 105, 130);
  sun.addColorStop(0, 'rgba(255,244,190,0.95)');
  sun.addColorStop(0.35, 'rgba(255,230,150,0.55)');
  sun.addColorStop(1, 'rgba(255,230,150,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 420, 320);
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(150, 105, 34, 0, Math.PI * 2); ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 211 + time * (6 + i)) % (VIEW_W + 240)) - 120;
    const cy = 46 + (i % 3) * 34;
    for (const [ox, oy, r] of [[0, 0, 30], [28, 6, 22], [-28, 7, 20], [8, -12, 20]]) {
      ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Sea sparkle bands at the frame edges.
  ctx.fillStyle = `rgba(46,160,196,${0.25 + level * 0.2})`;
  ctx.fillRect(0, VIEW_H - 90, VIEW_W, 90);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const wx = (i * 97 + Math.sin(time * 1.4 + i) * 14) % VIEW_W;
    const wy = VIEW_H - 78 + (i % 4) * 19;
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 34, wy); ctx.stroke();
  }
}

function drawWaterTile(ctx, camera, tile, level, time) {
  const c = project(camera, tile.x + 0.5, tile.y + 0.5);
  const w = 64 * camera.scale, h = 32 * camera.scale;
  const deep = tile.kind === TILE.SEA;
  ctx.fillStyle = deep ? '#2799bd' : '#35b6cf';
  diamond(ctx, c.x, c.y, w + 1, h + 1);
  ctx.fill();
  if (camera.scale > 0.45) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = Math.max(1, 1.6 * camera.scale);
    const wob = Math.sin(time * 2.2 + tile.x * 1.3 + tile.y * 0.7) * 3 * camera.scale;
    ctx.beginPath();
    ctx.moveTo(c.x - w * 0.22 + wob, c.y);
    ctx.quadraticCurveTo(c.x + wob, c.y - h * 0.14, c.x + w * 0.22 + wob, c.y);
    ctx.stroke();
  }
  void level;
}

function drawGroundTile(ctx, camera, tile, level, time) {
  const flooded = tileFlooded(tile, level)
    || tile.kind === TILE.SEA || tile.kind === TILE.CANAL;
  if (flooded) {
    if (tile.kind === TILE.BRIDGE && level >= 0.45) {
      // The drowned bridge still ghosts under the water.
      const c = project(camera, tile.x + 0.5, tile.y + 0.5);
      ctx.fillStyle = 'rgba(160,145,120,0.8)';
      diamond(ctx, c.x, c.y, 64 * camera.scale, 32 * camera.scale);
      ctx.fill();
    }
    drawWaterTile(ctx, camera, { ...tile, kind: tile.kind === TILE.SEA ? TILE.SEA : TILE.CANAL }, level, time);
    return;
  }
  const c = project(camera, tile.x + 0.5, tile.y + 0.5);
  const w = 64 * camera.scale, h = 32 * camera.scale;
  let color = GROUND_COLORS[tile.kind] || '#e8dcc0';
  if (tile.kind === TILE.BUILDING) color = shade(districtById(tile.district).color, 66);
  ctx.fillStyle = color;
  diamond(ctx, c.x, c.y, w + 1, h + 1);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,95,60,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (tile.kind === TILE.DOCK && camera.scale > 0.4) {
    ctx.strokeStyle = 'rgba(90,55,25,0.55)';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(c.x - w * 0.3, c.y + i * h * 0.18);
      ctx.lineTo(c.x + w * 0.3, c.y + i * h * 0.18);
      ctx.stroke();
    }
  }
  if (tile.kind === TILE.ALLEY && level > 0.3) {
    ctx.fillStyle = `rgba(53,182,207,${(level - 0.3) * 0.9})`;
    diamond(ctx, c.x, c.y, w * 0.86, h * 0.86);
    ctx.fill();
  }
}

function drawBuilding(ctx, camera, tile, time) {
  const s = camera.scale;
  const district = districtById(tile.district);
  const wall = district.wall[tile.wall % district.wall.length];
  const roof = district.roof[tile.roof % district.roof.length];
  const base = project(camera, tile.x + 0.5, tile.y + 0.5);
  const w = 56 * s, h = 28 * s;
  const lift = tile.height * 13 * s;
  // Soft shadow to the south-east.
  ctx.fillStyle = 'rgba(60,50,30,0.18)';
  diamond(ctx, base.x + 7 * s, base.y + 4 * s, w + 8 * s, h + 4 * s);
  ctx.fill();
  // Two visible walls: left in shade, right lit.
  ctx.fillStyle = shade(wall, -34);
  ctx.beginPath();
  ctx.moveTo(base.x - w / 2, base.y);
  ctx.lineTo(base.x, base.y + h / 2);
  ctx.lineTo(base.x, base.y + h / 2 - lift);
  ctx.lineTo(base.x - w / 2, base.y - lift);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = wall;
  ctx.beginPath();
  ctx.moveTo(base.x + w / 2, base.y);
  ctx.lineTo(base.x, base.y + h / 2);
  ctx.lineTo(base.x, base.y + h / 2 - lift);
  ctx.lineTo(base.x + w / 2, base.y - lift);
  ctx.closePath(); ctx.fill();
  // Windows as warm dots on the lit wall.
  if (s > 0.42) {
    ctx.fillStyle = 'rgba(255,214,110,0.95)';
    const floors = Math.max(1, tile.height - 1);
    for (let f = 0; f < floors; f++) {
      for (let i = 0; i < 2; i++) {
        const wx = base.x + (8 + i * 13) * s;
        const wy = base.y + h * 0.18 - lift + (f + 0.7) * 12 * s - i * 5 * s;
        ctx.fillRect(wx, wy, 5 * s, 7 * s);
      }
    }
  }
  // Roof: a raised diamond with a ridge highlight.
  const roofY = base.y - lift - 7 * s;
  ctx.fillStyle = shade(roof, -26);
  ctx.beginPath();
  ctx.moveTo(base.x - w / 2 - 3 * s, base.y - lift);
  ctx.lineTo(base.x, roofY + h / 2);
  ctx.lineTo(base.x, base.y + h / 2 - lift);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(base.x + w / 2 + 3 * s, base.y - lift);
  ctx.lineTo(base.x, roofY + h / 2);
  ctx.lineTo(base.x, base.y + h / 2 - lift);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(roof, 16);
  diamond(ctx, base.x, roofY, w * 0.62, h * 0.62);
  ctx.fill();
  if (tile.landmark !== undefined) drawLandmarkIcon(ctx, camera, tile, base, lift, time);
}

function drawLandmarkIcon(ctx, camera, tile, base, lift, time) {
  const s = camera.scale;
  const lm = LANDMARKS[tile.landmark];
  const topY = base.y - lift - 14 * s;
  ctx.save();
  ctx.translate(base.x, topY);
  ctx.scale(s, s);
  if (lm.kind === 'lighthouse') {
    // The giant striped lighthouse: the one landmark every route points at.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(-17, 46); ctx.lineTo(-11, -96); ctx.lineTo(11, -96); ctx.lineTo(17, 46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d64541';
    for (const [y0, y1, w0, w1] of [[18, 46, 15.5, 17], [-34, -8, 13, 14.5], [-84, -60, 11.5, 12.5]]) {
      ctx.beginPath();
      ctx.moveTo(-w0, y0); ctx.lineTo(w0, y0); ctx.lineTo(w1, y1); ctx.lineTo(-w1, y1);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#22303c';
    ctx.fillRect(-13, -112, 26, 18);
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.arc(0, -103, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d64541';
    ctx.beginPath(); ctx.moveTo(-15, -112); ctx.lineTo(0, -130); ctx.lineTo(15, -112); ctx.closePath(); ctx.fill();
    // Sweeping beam.
    const beamAngle = Math.sin(time * 0.55) * 0.5;
    ctx.rotate(beamAngle);
    const beam = ctx.createLinearGradient(0, -103, 340, -103);
    beam.addColorStop(0, 'rgba(255,236,160,0.55)');
    beam.addColorStop(1, 'rgba(255,236,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(6, -110); ctx.lineTo(340, -142); ctx.lineTo(340, -64); ctx.lineTo(6, -96);
    ctx.closePath(); ctx.fill();
  } else if (lm.kind === 'bell' || lm.kind === 'clock') {
    ctx.fillStyle = '#f7f2ff';
    ctx.fillRect(-9, -52, 18, 52);
    ctx.fillStyle = '#5e4b8b';
    ctx.beginPath(); ctx.moveTo(-13, -52); ctx.lineTo(0, -76); ctx.lineTo(13, -52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = lm.kind === 'bell' ? '#e9c46a' : '#ffffff';
    ctx.beginPath(); ctx.arc(0, -40, 8, 0, Math.PI * 2); ctx.fill();
    if (lm.kind === 'clock') {
      ctx.strokeStyle = '#22303c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, -46); ctx.moveTo(0, -40); ctx.lineTo(5, -38); ctx.stroke();
    }
  } else if (lm.kind === 'mill') {
    ctx.strokeStyle = '#8a5a44'; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a = time * 0.7 + i * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(0, -34);
      ctx.lineTo(Math.cos(a) * 26, -34 + Math.sin(a) * 26); ctx.stroke();
    }
    ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.arc(0, -34, 5, 0, Math.PI * 2); ctx.fill();
  } else if (lm.kind === 'crane' || lm.kind === 'mast') {
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -52); ctx.lineTo(30, -44); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(28, -44); ctx.lineTo(28, -20); ctx.stroke();
    ctx.fillStyle = '#e4572e'; ctx.fillRect(22, -20, 12, 10);
  } else if (lm.kind === 'fountain') {
    ctx.fillStyle = '#7fd4e8';
    ctx.beginPath(); ctx.ellipse(0, 4, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath(); ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(dx, -26, dx * 1.7, 2); ctx.stroke();
    }
  } else if (lm.kind === 'arch') {
    ctx.strokeStyle = '#f2a65a'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 8, 24, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#ffe27a';
    for (const dx of [-18, -6, 6, 18]) { ctx.beginPath(); ctx.arc(dx, -12 + Math.abs(dx) * 0.4, 4, 0, Math.PI * 2); ctx.fill(); }
  } else if (lm.kind === 'gondola' || lm.kind === 'boat') {
    ctx.fillStyle = '#22303c';
    ctx.beginPath(); ctx.moveTo(-24, 2); ctx.quadraticCurveTo(0, 12, 24, 2);
    ctx.lineTo(18, -4); ctx.lineTo(-18, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e4572e'; ctx.fillRect(-7, -14, 14, 10);
  } else if (lm.kind === 'board') {
    ctx.fillStyle = '#7a4a2b'; ctx.fillRect(-3, -6, 6, 18);
    ctx.fillStyle = '#fff3dd'; ctx.fillRect(-20, -34, 40, 28);
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 3; ctx.strokeRect(-20, -34, 40, 28);
    ctx.fillStyle = '#e4572e';
    for (let i = 0; i < 3; i++) ctx.fillRect(-15, -29 + i * 8, 30 - i * 6, 4);
  } else if (lm.kind === 'lantern') {
    ctx.strokeStyle = '#22303c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -30); ctx.stroke();
    const glow = ctx.createRadialGradient(0, -36, 2, 0, -36, 26);
    glow.addColorStop(0, 'rgba(255,226,122,0.95)');
    glow.addColorStop(1, 'rgba(255,226,122,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -36, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(0, -36, 7, 0, Math.PI * 2); ctx.fill();
  } else {
    // Generic landmark pennant in the district colour.
    const district = districtById(lm.district);
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -34); ctx.stroke();
    ctx.fillStyle = district.color;
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(22, -27); ctx.lineTo(0, -20); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawTree(ctx, camera, tile) {
  const s = camera.scale;
  const c = project(camera, tile.x + 0.5, tile.y + 0.5);
  ctx.fillStyle = 'rgba(60,50,30,0.16)';
  ctx.beginPath(); ctx.ellipse(c.x + 5 * s, c.y + 3 * s, 13 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(c.x - 2 * s, c.y - 14 * s, 4 * s, 14 * s);
  for (const [ox, oy, r, col] of [[0, -26, 15, '#4e9a51'], [-10, -18, 11, '#5cab5e'], [10, -19, 11, '#438a47']]) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(c.x + ox * s, c.y + oy * s, r * s, 0, Math.PI * 2); ctx.fill();
  }
}

function drawMarketStall(ctx, camera, tile) {
  const s = camera.scale;
  const c = project(camera, tile.x + 0.5, tile.y + 0.5);
  const colors = ['#e4572e', '#1d9e8f', '#e9c46a', '#7c5cbf'];
  const col = colors[Math.floor(tile.seed * 4) % 4];
  ctx.fillStyle = '#8a5a44';
  ctx.fillRect(c.x - 15 * s, c.y - 8 * s, 30 * s, 9 * s);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff' : col;
    ctx.beginPath();
    ctx.moveTo(c.x - 19 * s + i * 9.5 * s, c.y - 8 * s);
    ctx.lineTo(c.x - 14 * s + i * 9.5 * s, c.y - 20 * s);
    ctx.lineTo(c.x - 4.5 * s + i * 9.5 * s, c.y - 20 * s);
    ctx.lineTo(c.x - 9.5 * s + i * 9.5 * s, c.y - 8 * s);
    ctx.closePath(); ctx.fill();
  }
}

function drawLamp(ctx, camera, tile, time) {
  const s = camera.scale;
  const c = project(camera, tile.x + 0.5, tile.y + 0.5);
  ctx.strokeStyle = '#33505e'; ctx.lineWidth = Math.max(1, 2.4 * s);
  ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x, c.y - 24 * s); ctx.stroke();
  const flicker = 0.85 + Math.sin(time * 7 + tile.seed * 20) * 0.15;
  ctx.fillStyle = `rgba(255,226,122,${flicker})`;
  ctx.beginPath(); ctx.arc(c.x, c.y - 27 * s, 4.4 * s, 0, Math.PI * 2); ctx.fill();
}

export function drawCharacter(ctx, camera, person, time, isPlayer = false) {
  // The player reads at island zoom: drawn larger than townsfolk so the
  // character and their boat stay legible in the wide establishing view,
  // while still occupying only a small share of the frame width.
  const s = camera.scale * (isPlayer ? 2.3 : 1);
  const bob = person.moving ? Math.abs(Math.sin(time * 9)) * 2.4 : Math.sin(time * 2 + (person.seed || 0)) * 0.8;
  const c = project(camera, person.x, person.y, bob);
  ctx.fillStyle = 'rgba(40,40,50,0.25)';
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 2 * s, 9 * s, 3.6 * s, 0, 0, Math.PI * 2); ctx.fill();
  if (person.mode === 'boat' || person.mode === 'gondola') {
    // Little boat with a striped canopy; the character stands at the stern.
    const hull = person.mode === 'gondola' ? '#22303c' : '#a63d40';
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(c.x - 26 * s, c.y - 2 * s);
    ctx.quadraticCurveTo(c.x, c.y + 12 * s, c.x + 26 * s, c.y - 2 * s);
    ctx.lineTo(c.x + 19 * s, c.y - 9 * s);
    ctx.lineTo(c.x - 19 * s, c.y - 9 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(c.x - 13 * s, c.y - 17 * s, 26 * s, 7 * s);
    ctx.fillStyle = '#e4572e';
    for (let i = 0; i < 3; i++) ctx.fillRect(c.x - 13 * s + i * 9 * s, c.y - 17 * s, 4.5 * s, 7 * s);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(c.x - 34 * s, c.y + 5 * s);
    ctx.quadraticCurveTo(c.x, c.y + 13 * s, c.x + 34 * s, c.y + 5 * s);
    ctx.stroke();
  }
  const bodyY = c.y - (person.mode === 'foot' || !person.mode ? 0 : 8 * s);
  ctx.fillStyle = person.color || '#e4572e';
  ctx.beginPath();
  ctx.moveTo(c.x - 7 * s, bodyY);
  ctx.lineTo(c.x - 5 * s, bodyY - 17 * s);
  ctx.lineTo(c.x + 5 * s, bodyY - 17 * s);
  ctx.lineTo(c.x + 7 * s, bodyY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(c.x, bodyY - 22 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = isPlayer ? '#e9c46a' : '#33505e';
  ctx.beginPath(); ctx.arc(c.x, bodyY - 25 * s, 6.4 * s, Math.PI, 0); ctx.fill();
  ctx.fillRect(c.x - 8 * s, bodyY - 26 * s, 16 * s, 2.6 * s);
  if (isPlayer) {
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = Math.max(1.5, 2.6 * s);
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 3 * s, 15 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Bouncing marker so the player reads at thumbnail size.
    const my = bodyY - 44 * s + Math.sin(time * 4) * 3 * s;
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(c.x, my + 10 * s); ctx.lineTo(c.x - 8 * s, my - 4 * s); ctx.lineTo(c.x + 8 * s, my - 4 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  if (person.bubble && person.bubbleUntil > time && s > 0.5) {
    ctx.font = `600 ${Math.round(13 * s)}px "Trebuchet MS", sans-serif`;
    const w = ctx.measureText(person.bubble).width + 16;
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.beginPath(); ctx.roundRect(c.x - w / 2, bodyY - 62 * s, w, 22 * s, 8 * s); ctx.fill();
    ctx.fillStyle = '#22303c'; ctx.textAlign = 'center';
    ctx.fillText(person.bubble, c.x, bodyY - 47 * s);
  }
}

export function drawGoldenRoute(ctx, camera, route, time) {
  if (!route || route.length < 2) return;
  const s = camera.scale;
  const points = route.map((n) => project(camera, n.x + 0.5, n.y + 0.5, 2));
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(138,90,0,0.65)';
  ctx.lineWidth = Math.max(7, 16 * s);
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = Math.max(4.5, 10 * s);
  ctx.setLineDash([18 * s + 5, 12 * s + 4]);
  ctx.lineDashOffset = -time * 46;
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.setLineDash([]);
  // Pulsing destination beacon.
  const dest = points[points.length - 1];
  const pulse = 12 + Math.sin(time * 4.5) * 4;
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.ellipse(dest.x, dest.y, pulse * s + 8, (pulse * s + 8) * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(dest.x, dest.y - 30 * s - Math.sin(time * 4.5) * 4, 7 * s + 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a00';
  ctx.font = `900 ${Math.round(13 * s + 4)}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('★', dest.x, dest.y - 25 * s - Math.sin(time * 4.5) * 4);
  ctx.restore();
}

const DISTRICT_LABEL_SPOTS = [
  ['bell', 10, 8], ['market', 21, 15], ['quay', 14, 25],
  ['gondola', 33, 20], ['light', 40, 13],
];

export function drawDistrictLabels(ctx, camera) {
  if (camera.scale > 0.95) return;
  ctx.save();
  ctx.textAlign = 'center';
  for (const [id, x, y] of DISTRICT_LABEL_SPOTS) {
    const d = districtById(id);
    const p = project(camera, x, y, 26);
    ctx.font = `900 ${Math.round(17 * camera.scale + 7)}px "Trebuchet MS", sans-serif`;
    const w = ctx.measureText(d.name.toUpperCase()).width + 22;
    ctx.fillStyle = 'rgba(255,252,244,0.88)';
    ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y - 15, w, 28, 14); ctx.fill();
    ctx.fillStyle = d.color;
    ctx.beginPath(); ctx.arc(p.x - w / 2 + 14, p.y - 1, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22303c';
    ctx.fillText(d.name.toUpperCase(), p.x + 7, p.y + 5);
  }
  ctx.restore();
}

// Draw the whole town for one water level. Tideglass calls this twice with two
// levels and clips each half, so the split view is the real game rendered twice.
export function drawHarborTown(ctx, camera, town, level, time, actors) {
  drawSkyAndSea(ctx, time, level);
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) drawGroundTile(ctx, camera, town.tiles[y][x], level, time);
  }
  // Tide shells glint on the sand while the water is out.
  if (level < 0.45) {
    for (const shell of town.shells) {
      if (shell.taken) continue;
      const p = project(camera, shell.x + 0.5, shell.y + 0.5, 2);
      ctx.fillStyle = '#fff0f6';
      ctx.beginPath(); ctx.arc(p.x, p.y, 5 * camera.scale + 2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e58bb1'; ctx.lineWidth = 1.6; ctx.stroke();
    }
  }
  const objects = [];
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const tile = town.tiles[y][x];
      if (tile.kind === TILE.BUILDING) objects.push({ depth: x + y, draw: () => drawBuilding(ctx, camera, tile, time) });
      else if (tile.tree && (tile.kind === TILE.GRASS || tile.kind === TILE.PLAZA)) {
        objects.push({ depth: x + y, draw: () => drawTree(ctx, camera, tile) });
      } else if (tile.stall && tile.kind === TILE.PLAZA) {
        objects.push({ depth: x + y, draw: () => drawMarketStall(ctx, camera, tile) });
      } else if (tile.lamp && (tile.kind === TILE.STREET || tile.kind === TILE.DOCK)) {
        objects.push({ depth: x + y, draw: () => drawLamp(ctx, camera, tile, time) });
      }
    }
  }
  for (const npc of actors.npcs) {
    objects.push({ depth: npc.x + npc.y, draw: () => drawCharacter(ctx, camera, npc, time) });
  }
  for (const boat of actors.decorBoats) {
    objects.push({
      depth: boat.x + boat.y,
      draw: () => drawCharacter(ctx, camera, { ...boat, mode: 'boat', color: boat.color, moving: true }, time + boat.seed * 9),
    });
  }
  objects.push({
    depth: actors.player.x + actors.player.y + 0.01,
    draw: () => drawCharacter(ctx, camera, actors.player, time, true),
  });
  objects.sort((a, b) => a.depth - b.depth);
  for (const o of objects) o.draw();
  drawDistrictLabels(ctx, camera);
}
