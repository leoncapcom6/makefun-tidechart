// Keyboard and mouse input: WASD/arrows move, Shift runs, E interacts, G is the
// Tideglass, M the ledger map, B the task board, mouse drag pans the camera and
// the wheel zooms between street level and the whole-island establishing shot.

export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false, run: false,
    pressed: new Set(), mouseX: 0, mouseY: 0, dragging: false,
    dragDX: 0, dragDY: 0, wheel: 0, clicked: false,
  };
  const keyMap = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  };
  window.addEventListener('keydown', (e) => {
    if (keyMap[e.code]) { input[keyMap[e.code]] = true; e.preventDefault(); }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.run = true;
    if (!e.repeat) input.pressed.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    if (keyMap[e.code]) input[keyMap[e.code]] = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.run = false;
  });
  canvas.addEventListener('pointerdown', (e) => {
    input.dragging = true; input.clicked = true;
    input.mouseX = e.offsetX; input.mouseY = e.offsetY;
  });
  window.addEventListener('pointerup', () => { input.dragging = false; });
  canvas.addEventListener('pointermove', (e) => {
    if (input.dragging) {
      input.dragDX += e.offsetX - input.mouseX;
      input.dragDY += e.offsetY - input.mouseY;
    }
    input.mouseX = e.offsetX; input.mouseY = e.offsetY;
  });
  canvas.addEventListener('wheel', (e) => {
    input.wheel += Math.sign(e.deltaY);
    e.preventDefault();
  }, { passive: false });
  return input;
}

export function consumePress(input, code) {
  if (input.pressed.has(code)) { input.pressed.delete(code); return true; }
  return false;
}

export function endInputFrame(input) {
  input.pressed.clear();
  input.dragDX = 0; input.dragDY = 0; input.wheel = 0; input.clicked = false;
}

export const CONTROL_HINTS = [
  ['WASD / Arrows', 'walk · sail'],
  ['Shift', 'hurry'],
  ['E', 'talk · collect · dock · gondola'],
  ['G', 'Tideglass: low vs high split view'],
  ['M', 'ledger map'],
  ['B', 'task board'],
  ['Mouse', 'drag to pan · wheel to zoom'],
];
