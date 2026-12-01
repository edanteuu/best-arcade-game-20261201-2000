// Particle bursts, score popups and screen shake: the juice layer. Particles
// are plain points with velocity, drag and a fading life; popups float up
// from the event that earned them.

export function spawnBurst(state, x, y, color, count, speed, size) {
  for (let i = 0; i < count; i += 1) {
    const angle = state.rng.nextFloat() * Math.PI * 2;
    const v = state.rng.range(speed * 0.25, speed);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: state.rng.range(0.25, 0.7),
      maxLife: 0.7,
      color,
      size: state.rng.range(size * 0.5, size),
    });
  }
  if (state.particles.length > 420) state.particles.splice(0, state.particles.length - 420);
}

export function spawnPopup(state, x, y, text, color, big) {
  state.popups.push({ x, y, text, color, life: big ? 1.3 : 0.9, maxLife: big ? 1.3 : 0.9, big: Boolean(big) });
  if (state.popups.length > 24) state.popups.shift();
}

export function addScreenShake(state, amount) {
  state.shake = Math.min(22, state.shake + amount);
}

export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const popup of state.popups) {
    popup.life -= dt;
    popup.y -= 42 * dt;
  }
  state.popups = state.popups.filter((popup) => popup.life > 0);
  state.shake = Math.max(0, state.shake - dt * 46);
}

export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawPopups(ctx, state) {
  ctx.textAlign = 'center';
  for (const popup of state.popups) {
    const alpha = Math.min(1, popup.life / (popup.maxLife * 0.55));
    ctx.globalAlpha = alpha;
    ctx.font = popup.big ? '900 34px "Arial Black", Arial, sans-serif' : '900 22px "Arial Black", Arial, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(4,6,20,0.85)';
    ctx.strokeText(popup.text, popup.x, popup.y);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.globalAlpha = 1;
}
