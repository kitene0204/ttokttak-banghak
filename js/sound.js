import { S } from './store.js';
let ctx;
function note(f, at, d, type = 'triangle', v = 0.16) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d);
}
const TUNES = { tick: [[1500, 0, 0.03, 'square', 0.03]], pop: [[520, 0, 0.09], [780, 0.05, 0.12]], off: [[420, 0, 0.1], [300, 0.06, 0.13]], ding: [[784, 0, 0.3], [1047, 0.16, 0.3], [1319, 0.32, 0.6]], cheer: [[523, 0, 0.2], [659, 0.12, 0.2], [784, 0.24, 0.2], [1047, 0.36, 0.7]] };
export function play(k) {
  if (!S.sound) return;
  try { ctx ||= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); TUNES[k].forEach((n) => note(...n)); } catch { /* 소리를 못 내는 기기 */ }
}
export function speak(text, force) {
  if (!('speechSynthesis' in window) || !(S.voice || force)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, ''));
  u.lang = 'ko-KR'; u.rate = 0.95; u.voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith('ko')) || null;
  speechSynthesis.speak(u);
}
export function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.getElementById('cheer'), c = cv.getContext('2d'), css = getComputedStyle(document.documentElement);
  cv.hidden = false; cv.width = innerWidth; cv.height = innerHeight;
  const cols = [1, 2, 3, 4].map((i) => css.getPropertyValue(`--cheer-${i}`));
  const ps = Array.from({ length: 130 }, () => ({ x: innerWidth / 2, y: innerHeight * 0.45, vx: (Math.random() - 0.5) * 17, vy: -Math.random() * 16 - 4, r: Math.random() * 6, s: 6 + Math.random() * 8, c: cols[Math.floor(Math.random() * 4)] }));
  const t0 = performance.now();
  (function step(t) {
    c.clearRect(0, 0, cv.width, cv.height);
    for (const p of ps) { p.vy += 0.42; p.x += p.vx; p.y += p.vy; p.vx *= 0.985; p.r += 0.14; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.6); c.restore(); }
    if (t - t0 < 2600) requestAnimationFrame(step); else cv.hidden = true;
  })(t0);
}
