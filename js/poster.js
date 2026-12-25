// A4 한 장 그림 (인쇄와 그림 저장에 함께 쓴다). 고른 글꼴과 색을 그대로 따른다.
import { DAY, mod, len, sorted, fmt, nameOf, emojiOf } from './plan.js';
import { ACT } from './acts.js';
import { SKY } from './dial.js';
import { PALS, FONTS, themeOf } from './looks.js';
const EM = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';

/** look: {pal, font}. 종이에 뽑으니 언제나 밝은 바탕으로 그린다 */
export async function poster({ season, blocks, plan, look, dayName }) {
  const box = document.createElement('div');
  box.dataset.season = season; box.dataset.theme = 'light';
  const pal = PALS.find((p) => p.id === look.pal);
  if (pal) for (const [k, v] of Object.entries(themeOf(pal, false))) box.style.setProperty(k, v);
  document.body.append(box);
  const css = getComputedStyle(box), V = (k) => css.getPropertyValue(k).trim();
  const col = Object.fromEntries(['bg', 'paper', 'ink', 'sub', 'accent', 'line', 'soft'].map((k) => [k, V(`--color-${k}`)]));
  const cray = (b) => V(`--c-${ACT[b.act].color}`), pen = V('--on-crayon');
  const sky = { night: V('--sky-night'), dawn: V('--sky-dawn'), day: V('--sky-day') }, hatch = V('--hatch');
  const T = `"LINESeedKR-Bd","Malgun Gothic",sans-serif`, B = `"${FONTS.find((f) => f.id === look.font)?.family}","Pretendard","Malgun Gothic",sans-serif`;
  const words = blocks.map(nameOf).join('') + plan.who + plan.vow + '의여름겨울방학생활계획표나다짐평일주말매일오전오후밤낮시분0123456789';
  await Promise.allSettled([document.fonts.load(`700 60px ${T}`, words), document.fonts.load(`40px ${B}`, words)]);

  const cv = document.createElement('canvas'), W = 1488, H = 2105; cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const text = (s, x, y, size, o = {}) => {
    c.font = `${o.title ? 700 : 400} ${size}px ${o.em ? EM : o.title ? T : B}`; c.fillStyle = o.color || col.ink; c.textAlign = o.align || 'center'; c.textBaseline = 'middle';
    const w = c.measureText(s).width; if (o.max && w > o.max) { c.font = c.font.replace(/[\d.]+px/, `${Math.floor(size * o.max / w)}px`); }
    c.fillText(s, x, y);
  };
  c.fillStyle = col.paper; c.fillRect(0, 0, W, H);
  c.lineJoin = 'round';
  c.strokeStyle = col.sub; c.lineWidth = 8; c.beginPath(); c.roundRect(40, 40, W - 80, H - 80, 46); c.stroke();
  const holiday = season === 'summer' ? '여름방학' : '겨울방학';
  text(`${plan.who ? `${plan.who}의 ` : ''}${holiday} 생활계획표`, W / 2, 142, 84, { title: true, color: col.accent, max: W - 240 });
  const d = (s) => s.slice(5).replace(/^0?(\d+)-0?(\d+)$/, '$1월 $2일');
  text(`${dayName ? `${dayName}  ` : ''}${d(plan.from)}부터 ${d(plan.to)}까지`, W / 2, 222, 40, { color: col.sub });

  const cx = W / 2, cy = 845, R = 478, ang = (m) => (m / DAY) * 2 * Math.PI - Math.PI / 2, at = (r, m) => [cx + r * Math.cos(ang(m)), cy + r * Math.sin(ang(m))];
  const [up, down] = SKY[season];
  const ring = (s, e, color) => { c.strokeStyle = color; c.lineWidth = 48; c.beginPath(); c.arc(cx, cy, R + 34, ang(s), ang(s + mod(e - s))); c.stroke(); };
  ring(down + 40, up - 40, sky.night); ring(up - 40, up + 40, sky.dawn); ring(up + 40, down - 40, sky.day); ring(down - 40, down + 40, sky.dawn);
  c.strokeStyle = col.ink; c.lineWidth = 6; for (const r of [R, R + 62]) { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); }
  text('🌙', cx, cy - R - 32, 46, { em: true }); text('☀️', cx, cy + R + 32, 48, { em: true });
  for (let h = 0; h < 24; h++) { const big = h % 6 === 0, [x, y] = at(R + 92, h * 60); text(String(h % 12 || 12), x, y, big ? 50 : 34, { title: big, color: big ? col.ink : col.sub }); }
  for (const b of blocks) {
    const L = len(b), a0 = ang(b.s), a1 = ang(b.s + L);
    c.save(); c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R - 3, a0, a1); c.closePath(); c.fillStyle = cray(b); c.fill(); c.strokeStyle = col.paper; c.lineWidth = 8; c.stroke();
    c.clip(); c.strokeStyle = hatch; c.lineWidth = 5; c.beginPath(); for (let i = -R * 2; i < R * 2; i += 15) { c.moveTo(cx + i, cy - R); c.lineTo(cx + i + R, cy + R); } c.stroke(); c.restore();
    if (L < 30) continue;
    const m = b.s + L / 2, name = nameOf(b);
    if (L >= 150) { const [x, y] = at(L > 420 ? 280 : 318, m); text(emojiOf(b), x, y - 28, 74, { em: true }); text(name, x, y + 40, 46, { color: pen, max: 290 }); }
    else {
      const [x, y] = at(R - 42, m); text(emojiOf(b), x, y, L >= 60 ? 52 : 30, { em: true });
      const [u, v] = at(R - 78, m), left = mod(m) > 720;
      c.save(); c.translate(u, v); c.rotate(ang(m) + (left ? Math.PI : 0)); text(name, 0, 0, L >= 90 ? 42 : L >= 60 ? 38 : 25, { color: pen, align: left ? 'left' : 'right', max: 250 }); c.restore();
    }
  }
  c.fillStyle = col.ink; c.beginPath(); c.arc(cx, cy, 22, 0, 7); c.fill();

  // 아래: 시간표와 다짐
  const top = 1470, bottom = plan.vow ? 1880 : 2030, rows = sorted(blocks), cols = rows.length > 16 ? 3 : 2, per = Math.ceil(rows.length / cols) || 1;
  const lh = Math.min(66, (bottom - top) / per), cw = (W - 200) / cols;
  rows.forEach((b, i) => {
    const x = 100 + Math.floor(i / per) * cw, y = top + (i % per) * lh + lh / 2, fs = Math.min(34, lh * 0.6);
    c.fillStyle = cray(b); c.beginPath(); c.roundRect(x, y - lh * 0.42, lh * 0.84, lh * 0.84, 12); c.fill();
    text(emojiOf(b), x + lh * 0.42, y + 2, lh * 0.52, { em: true });
    text(fmt(b.s), x + lh + 6, y, fs, { align: 'left', color: col.sub, max: cw * 0.4 });
    text(nameOf(b), x + lh + cw * 0.4 + 6, y, fs, { align: 'left', max: cw * 0.58 - lh });
  });
  if (plan.vow) {
    c.fillStyle = col.soft; c.beginPath(); c.roundRect(100, 1910, W - 200, 116, 30); c.fill();
    text('나의 다짐', 140, 1968, 38, { title: true, align: 'left', color: col.accent }); text(plan.vow, 340, 1968, 40, { align: 'left', max: W - 490 });
  }
  box.remove();
  return cv;
}
export const blobOf = (cv) => new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('그림'))), 'image/png'));
export async function printAll(canvases) {
  const box = document.getElementById('print');
  box.querySelectorAll('img').forEach((i) => URL.revokeObjectURL(i.src)); box.replaceChildren();
  for (const cv of canvases) { const i = new Image(); i.src = URL.createObjectURL(await blobOf(cv)); await i.decode(); box.append(i); }
  window.print();
}
