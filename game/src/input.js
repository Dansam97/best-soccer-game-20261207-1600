// input.js — keyboard and mouse state for the human player.
// The rest of the game polls this object once a frame; nothing here knows about soccer.

export const input = {
  up: false,
  down: false,
  left: false,
  right: false,
  sprint: false,
  passHeld: false,
  shootHeld: false,
  mouseX: 0, // in canvas pixels
  mouseY: 0,
  mouseDown: false,
  // Edge-triggered presses, consumed by the match each frame.
  pressed: { start: false, restart: false, pass: false },
};

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  KeyK: 'shootHeld',
  Space: 'shootHeld',
  KeyJ: 'passHeld',
};

export function bindInput(canvas) {
  addEventListener('keydown', (e) => {
    const field = KEYMAP[e.code];
    if (field) {
      input[field] = true;
      if (field === 'passHeld' && !e.repeat) input.pressed.pass = true;
      e.preventDefault();
    }
    if (e.code === 'Enter' && !e.repeat) input.pressed.start = true;
    if (e.code === 'KeyR' && !e.repeat) input.pressed.restart = true;
  });
  addEventListener('keyup', (e) => {
    const field = KEYMAP[e.code];
    if (field) {
      input[field] = false;
      e.preventDefault();
    }
  });
  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
  };
  canvas.addEventListener('mousemove', toCanvas);
  canvas.addEventListener('mousedown', (e) => {
    toCanvas(e);
    input.mouseDown = true;
    input.pressed.start = true;
  });
  addEventListener('mouseup', () => {
    // A click that ends without a charged shot counts as a pass press.
    if (input.mouseDown) input.pressed.pass = true;
    input.mouseDown = false;
  });
  canvas.addEventListener('mouseleave', () => { input.mouseDown = false; });
}

// Called by the match at the end of each frame so a press fires exactly once.
export function consumePresses() {
  input.pressed.start = false;
  input.pressed.restart = false;
  input.pressed.pass = false;
}
