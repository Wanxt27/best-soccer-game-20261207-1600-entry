// input.js — keyboard and mouse, one clear job: turn presses and clicks
// into a movement direction, a sprint flag, and a click the game can act on.

export function createInput() {
  return {
    keys: new Set(),
    dir: { x: 0, y: 0 },
    sprint: false,
    kickQueued: false, // Space pressed since last frame
    click: null, // { x, y } in canvas coordinates, consumed once
    restartQueued: false, // R pressed since last frame
  };
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    input.keys.add(e.code);
    if (e.code === 'Space') input.kickQueued = true;
    if (e.code === 'KeyR') input.restartQueued = true;
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
  });
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.click = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  });
}

export function pollInput(input) {
  const k = input.keys;
  let x = 0;
  let y = 0;
  if (k.has('ArrowLeft') || k.has('KeyA')) x -= 1;
  if (k.has('ArrowRight') || k.has('KeyD')) x += 1;
  if (k.has('ArrowUp') || k.has('KeyW')) y -= 1;
  if (k.has('ArrowDown') || k.has('KeyS')) y += 1;
  input.dir = { x, y };
  input.sprint = k.has('ShiftLeft') || k.has('ShiftRight');
}

// Mouse click handling: click a teammate to take control of them;
// click open grass while you have the ball to pass toward it.
export function handleClick(input, players, ball, kickToward) {
  if (!input.click) return null;
  const { x, y } = input.click;
  input.click = null;
  // Teammate nearby? Take control of them.
  for (const p of players) {
    if (p.team !== 0 || p.controlled) continue;
    if (Math.hypot(p.x - x, p.y - y) < 30) {
      for (const q of players) q.controlled = false;
      p.controlled = true;
      return 'select';
    }
  }
  // Otherwise pass toward the click if we hold the ball.
  const me = players.find((p) => p.controlled);
  if (me && ball.owner === me && me.kickCd <= 0) {
    kickToward(me, x, y);
    return 'pass';
  }
  return null;
}
