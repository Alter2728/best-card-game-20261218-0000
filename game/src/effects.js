// Feel: drifting embers, damage floaters, spark bursts and tiny synthesized
// sounds (WebAudio, no audio files). Everything here is decoration; the
// engine never waits on it.

export function startEmbers(container) {
  for (let i = 0; i < 26; i++) {
    const mote = document.createElement('i');
    const size = 3 + Math.random() * 6;
    mote.style.width = mote.style.height = size + 'px';
    mote.style.left = Math.random() * 100 + '%';
    mote.style.animationDuration = 7 + Math.random() * 9 + 's';
    mote.style.animationDelay = -Math.random() * 12 + 's';
    container.appendChild(mote);
  }
}

export function floater(anchorEl, text, colour) {
  if (!anchorEl) return;
  const r = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  if (colour) el.style.color = colour;
  el.style.left = (r.left + r.width / 2 - 20) + 'px';
  el.style.top = (r.top + 6) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

export function burst(anchorEl) {
  if (!anchorEl) return;
  const r = anchorEl.getBoundingClientRect();
  for (let i = 0; i < 14; i++) {
    const spark = document.createElement('div');
    spark.className = 'spark';
    spark.style.left = (r.left + r.width / 2) + 'px';
    spark.style.top = (r.top + r.height / 2) + 'px';
    const angle = (i / 14) * Math.PI * 2;
    spark.style.setProperty('--dx', Math.cos(angle) * (46 + Math.random() * 40) + 'px');
    spark.style.setProperty('--dy', Math.sin(angle) * (46 + Math.random() * 40) + 'px');
    document.body.appendChild(spark);
    setTimeout(() => spark.remove(), 850);
  }
}

let audioCtx = null;
function tone(freq, dur, type, gain) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audioCtx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch { /* sound is optional */ }
}

export const sfx = {
  play:   () => { tone(392, 0.14, 'triangle', 0.12); tone(587, 0.18, 'triangle', 0.10); },
  hit:    () => tone(140, 0.16, 'sawtooth', 0.14),
  face:   () => { tone(98, 0.3, 'sawtooth', 0.18); tone(65, 0.4, 'triangle', 0.16); },
  spell:  () => { tone(880, 0.22, 'sine', 0.10); tone(1175, 0.3, 'sine', 0.08); },
  heal:   () => tone(659, 0.25, 'sine', 0.10),
  win:    () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.14), i * 150)),
  loss:   () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.45, 'triangle', 0.13), i * 170)),
};
