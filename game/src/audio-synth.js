// Web Audio synthesis: every sound is generated, no audio files. A short
// bass-and-arpeggio loop runs under the action; effects sit on top. Audio
// only starts after the first user gesture, as browsers require.

export function createAudioSynth() {
  let ctx = null;
  let master = null;
  let muted = false;
  let musicTimer = 0;
  let stepIndex = 0;
  const bassLine = [55, 55, 65.41, 55, 49, 49, 73.42, 82.41];
  const arpLine = [220, 261.63, 329.63, 440, 329.63, 261.63, 392, 523.25];

  function ensureStarted() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  }

  function tone(freq, duration, type, volume, slideTo) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseBurst(duration, volume, filterFreq) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  function playCatch(multiplier) {
    tone(520 + multiplier * 70, 0.12, 'triangle', 0.22, 780 + multiplier * 90);
  }
  function playCrystal() {
    tone(880, 0.1, 'sine', 0.2);
    tone(1320, 0.16, 'sine', 0.16);
  }
  function playNearMiss() {
    tone(340, 0.08, 'sawtooth', 0.07, 620);
  }
  function playDeath() {
    noiseBurst(0.45, 0.5, 900);
    tone(160, 0.4, 'sawtooth', 0.25, 40);
  }
  function playBomb() {
    noiseBurst(0.7, 0.6, 500);
    tone(90, 0.6, 'sine', 0.4, 30);
  }
  function playShieldHit() {
    tone(300, 0.15, 'square', 0.15, 180);
  }
  function playWaveClear() {
    tone(523.25, 0.12, 'triangle', 0.2);
    tone(659.25, 0.12, 'triangle', 0.2);
    tone(783.99, 0.2, 'triangle', 0.22);
  }
  function playWarning() {
    tone(196, 0.16, 'square', 0.14);
    tone(185, 0.16, 'square', 0.14);
  }
  function playLaser() {
    tone(1400, 0.18, 'sawtooth', 0.06, 300);
  }
  function playBossFire() {
    tone(220, 0.14, 'sawtooth', 0.09, 110);
  }
  function playBossDown() {
    noiseBurst(0.8, 0.55, 700);
    tone(523.25, 0.14, 'triangle', 0.2);
    tone(783.99, 0.22, 'triangle', 0.22);
    tone(1046.5, 0.3, 'triangle', 0.2);
  }
  function playOverdrive() {
    tone(440, 0.1, 'square', 0.12, 880);
    tone(880, 0.16, 'square', 0.1, 1320);
  }
  function playFever() {
    tone(440, 0.1, 'triangle', 0.2, 660);
    tone(660, 0.1, 'triangle', 0.2, 880);
    tone(880, 0.18, 'triangle', 0.22, 1174.66);
  }
  function playMilestone() {
    tone(783.99, 0.1, 'square', 0.12);
    tone(1174.66, 0.16, 'square', 0.12);
  }
  function playObjective() {
    tone(659.25, 0.09, 'sine', 0.2);
    tone(987.77, 0.14, 'sine', 0.2);
  }
  function playLancerDash() {
    tone(1800, 0.22, 'sawtooth', 0.05, 240);
  }
  function playExtraLife() {
    tone(659.25, 0.1, 'triangle', 0.2);
    tone(987.77, 0.22, 'triangle', 0.2);
  }

  function updateMusic(dt, playing) {
    if (!ctx || muted || !playing) return;
    musicTimer -= dt;
    if (musicTimer > 0) return;
    musicTimer = 0.21;
    const bass = bassLine[stepIndex % bassLine.length];
    const arp = arpLine[stepIndex % arpLine.length];
    tone(bass, 0.2, 'triangle', 0.13);
    if (stepIndex % 2 === 0) tone(arp, 0.12, 'sine', 0.05);
    stepIndex += 1;
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.5;
    return muted;
  }

  return {
    ensureStarted, updateMusic, toggleMute,
    playCatch, playCrystal, playNearMiss, playDeath, playBomb,
    playShieldHit, playWaveClear, playWarning, playLaser, playExtraLife,
    playBossFire, playBossDown, playOverdrive,
    playFever, playMilestone, playObjective, playLancerDash,
    isMuted: () => muted,
  };
}
