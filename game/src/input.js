// Sunny Furrow Farm — input.
// Tracks which keys are held and which were just pressed, plus the mouse
// position and clicks on the canvas. The game reads edges (justPressed)
// for one-shot actions and held keys for walking.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouseX: 0,
    mouseY: 0,
    clicked: false, // a fresh left click this frame (canvas coords)
    mouseDown: false,
  };

  const keyName = (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    return k;
  };

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!input.keys.has(k)) input.pressed.add(k);
    input.keys.add(k);
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(keyName(e));
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });

  const toCanvas = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    const p = toCanvas(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return input;
}

// Call once per frame after the game has read the input.
export function endFrame(input) {
  input.pressed.clear();
  input.clicked = false;
}

export function isDown(input, ...names) {
  return names.some((n) => input.keys.has(n));
}

export function wasPressed(input, ...names) {
  return names.some((n) => input.pressed.has(n));
}
