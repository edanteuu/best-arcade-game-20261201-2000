// Keyboard and mouse state. Movement keys are read every frame so the drone
// answers in the same frame; one-shot actions (bomb, pause, mute) are queued
// and drained by the game loop.

export const FIELD_WIDTH = 1280;
export const FIELD_HEIGHT = 800;

export function createInput(canvas, view) {
  const held = new Set();
  const queue = [];
  const mouse = { x: FIELD_WIDTH / 2, y: FIELD_HEIGHT * 0.7, active: false, lastMoveAt: -10 };

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width * canvas.width;
    const py = (event.clientY - rect.top) / rect.height * canvas.height;
    mouse.x = (px - view.offsetX) / view.scale;
    mouse.y = (py - view.offsetY) / view.scale;
    mouse.active = true;
    mouse.lastMoveAt = performance.now() / 1000;
  }

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) event.preventDefault();
    if (event.repeat) return;
    held.add(code);
    if (code === 'Space' || code === 'Enter') queue.push('confirm');
    else if (code === 'KeyP' || code === 'Escape') queue.push('pause');
    else if (code === 'KeyM') queue.push('mute');
    else if (code === 'Digit1') queue.push('pick1');
    else if (code === 'Digit2') queue.push('pick2');
    else if (code === 'Digit3') queue.push('pick3');
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('mousemove', toField);
  canvas.addEventListener('mousedown', (event) => {
    toField(event);
    queue.push('confirm');
  });
  canvas.addEventListener('touchmove', (event) => {
    if (event.touches[0]) toField(event.touches[0]);
    event.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchstart', (event) => {
    if (event.touches[0]) toField(event.touches[0]);
    queue.push('confirm');
  }, { passive: true });

  function moveVector() {
    let x = 0;
    let y = 0;
    if (held.has('ArrowLeft') || held.has('KeyA')) x -= 1;
    if (held.has('ArrowRight') || held.has('KeyD')) x += 1;
    if (held.has('ArrowUp') || held.has('KeyW')) y -= 1;
    if (held.has('ArrowDown') || held.has('KeyS')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  function mouseIsSteering(nowSeconds) {
    return mouse.active && nowSeconds - mouse.lastMoveAt < 4;
  }

  function takeActions() {
    const actions = queue.splice(0, queue.length);
    return actions;
  }

  return { moveVector, mouse, mouseIsSteering, takeActions };
}
