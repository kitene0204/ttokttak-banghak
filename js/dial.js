// 24시간 둥근 시계. 끌어서 시간을 고르고, 조각의 끝을 당겨 늘이고 줄인다.
import { DAY, mod, len, put, at, gaps, fmt, nameOf, emojiOf, uid } from './plan.js';
import { ACT } from './acts.js';
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const SKY = { summer: [330, 1185], winter: [460, 1045] }; // 해 뜨는 때, 지는 때 (분)
export const R = 352, R1 = 366, R2 = 412;
const pt = (r, m) => { const a = (m / DAY) * 2 * Math.PI; return [500 + r * Math.sin(a), 500 - r * Math.cos(a)].map((v) => +v.toFixed(1)); };
export const pie = (s, L, r = R) => {
  if (L >= DAY) return `M500 ${500 - r}A${r} ${r} 0 1 1 499.9 ${500 - r}Z`;
  const [x, y] = pt(r, s), [u, v] = pt(r, s + L);
  return `M500 500L${x} ${y}A${r} ${r} 0 ${L > 720 ? 1 : 0} 1 ${u} ${v}Z`;
};
const arc = (s, e, r, cls) => { const L = mod(e - s), [x, y] = pt(r, s), [u, v] = pt(r, e); return `<path class="${cls}" d="M${x} ${y}A${r} ${r} 0 ${L > 720 ? 1 : 0} 1 ${u} ${v}"/>`; };
let count = 0;

function label(b) {
  const L = len(b), m = mod(b.s + L / 2), name = esc(nameOf(b)), n = [...nameOf(b)].length;
  if (L < 30) return '';
  if (L >= 150) {
    const [x, y] = pt(L > 420 ? 205 : 232, m), size = Math.min(44, 230 / n + 8);
    return `<text class="em" x="${x}" y="${y - 6}" font-size="54">${esc(emojiOf(b))}</text><text x="${x}" y="${y + 46}" font-size="${size.toFixed(0)}">${name}</text>`;
  }
  // 좁은 조각은 바깥을 향해 눕혀 쓴다. 왼쪽 반은 뒤집어서 바로 읽히게
  const deg = (m / DAY) * 360, left = deg > 180, size = Math.min(L >= 90 ? 31 : L >= 60 ? 28 : 19, 178 / n + 4);
  const [x, y] = pt(318, m), [u, v] = pt(L < 60 ? 299 : 284, m), t = left ? deg + 90 : deg - 90;
  return `<text class="em" x="${x}" y="${y}" font-size="${L >= 60 ? 40 : 24}" dominant-baseline="central">${esc(emojiOf(b))}</text>
    <text x="${u}" y="${v}" font-size="${size.toFixed(0)}" text-anchor="${left ? 'start' : 'end'}" dominant-baseline="central" transform="rotate(${t.toFixed(1)} ${u} ${v})">${name}</text>`;
}

/** 시계 그림 (글자로 된 SVG 속) */
export function draw({ blocks, season, sel, range, now, edit, mini }) {
  const id = `d${++count}`, [up, down] = SKY[season], out = [];
  out.push(`<defs><pattern id="${id}" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path class="hatch" d="M0 3H15M0 10H15"/></pattern></defs>`);
  out.push(`<circle class="face" cx="500" cy="500" r="${R2 + 8}"/>`);
  const r = (R1 + R2) / 2;
  out.push(arc(down + 40, up - 40, r, 'sky night'), arc(up - 40, up + 40, r, 'sky dawn'), arc(up + 40, down - 40, r, 'sky day'), arc(down - 40, down + 40, r, 'sky dawn'));
  if (!mini) for (const m of [100, 200, 1240, 1340]) { const [x, y] = pt(r + (m % 200 ? 8 : -8), m); out.push(`<circle class="star" cx="${x}" cy="${y}" r="4"/>`); }
  out.push(`<text class="em" x="500" y="${500 - r}" font-size="44" dominant-baseline="central">🌙</text><text class="em" x="500" y="${500 + r}" font-size="48" dominant-baseline="central">${season === 'summer' ? '🌞' : '☀️'}</text>`);
  if (!mini) for (let h = 0; h < 24; h++) {
    const [x, y] = pt(452, h * 60), big = h % 6 === 0, [a, b] = pt(R + 1, h * 60), [c, d] = pt(R + 13, h * 60);
    out.push(`<path class="tick" d="M${a} ${b}L${c} ${d}"/><text class="num${big ? ' big' : ''}" x="${x}" y="${y}" dominant-baseline="central">${h % 12 || 12}</text>`);
  }
  out.push(`<circle class="empty" cx="500" cy="500" r="${R}"/>`);
  if (!mini) for (let h = 0; h < 24; h++) { const [a, b] = pt(R, h * 60); out.push(`<path class="guide" d="M500 500L${a} ${b}"/>`); }
  for (const b of blocks) {
    const d = pie(b.s, len(b));
    out.push(`<g class="seg${b.id === sel ? ' on' : ''}" ${edit ? `data-id="${b.id}" tabindex="0" role="button" aria-label="${esc(`${nameOf(b)}, ${fmt(b.s)}부터 ${fmt(b.e)}까지`)}"` : ''}><path d="${d}" style="fill:var(--c-${ACT[b.act].color})"/><path d="${d}" fill="url(#${id})"/>${mini ? '' : label(b)}</g>`);
  }
  if (range) out.push(`<path class="range" d="${pie(range.s, mod(range.e - range.s) || DAY)}"/>`);
  const on = blocks.find((b) => b.id === sel);
  if (on && edit) {
    out.push(`<path class="ring" d="${pie(on.s, len(on))}"/>`);
    for (const k of ['s', 'e']) { const [x, y] = pt(R, on[k]); out.push(`<g class="knob" data-knob="${k}"><circle class="hit" cx="${x}" cy="${y}" r="58"/><circle class="dot" cx="${x}" cy="${y}" r="25"/><path d="M${x - 8} ${y - 7}v14M${x + 8} ${y - 7}v14"/></g>`); }
  }
  if (now != null) out.push(`<g class="hand" transform="rotate(${((now / DAY) * 360).toFixed(2)} 500 500)"><path class="wood" d="M484 512V196L500 150L516 196V512Z"/><path class="lead" d="M494 167L500 150L506 167Z"/><path class="line" d="M495 210V500M505 210V500"/></g>`);
  out.push(`<circle class="pin" cx="500" cy="500" r="${mini ? 26 : 17}"/>`);
  return out.join('');
}

/** 손가락·마우스로 고치는 시계 */
export class Dial {
  constructor(svg, opt) {
    this.svg = svg; this.o = opt; this.sel = null; this.range = null; this.act = null;
    svg.addEventListener('pointerdown', (e) => this.down(e));
    svg.addEventListener('pointermove', (e) => this.move(e));
    svg.addEventListener('pointerup', (e) => this.up(e));
    svg.addEventListener('pointercancel', () => { if (this.act?.base) this.o.preview(this.act.base); this.act = null; this.range = null; this.render(); });
    svg.addEventListener('keydown', (e) => { const g = e.target.closest('[data-id]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.pick(g.dataset.id); } });
    this.render();
  }
  render() {
    const f = document.activeElement?.closest?.('[data-id]')?.dataset.id;
    this.svg.innerHTML = draw({ blocks: this.o.blocks(), season: this.o.season, sel: this.sel, range: this.range, edit: true });
    if (f) this.svg.querySelector(`[data-id="${f}"]`)?.focus({ preventScroll: true });
  }
  pick(id) { this.sel = id; this.range = null; this.render(); this.o.select(id); }
  pos(e) {
    const b = this.svg.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 1000 - 500, y = ((e.clientY - b.top) / b.height) * 1000 - 500;
    return { m: mod((Math.atan2(x, -y) / (2 * Math.PI)) * DAY), r: Math.hypot(x, y) };
  }
  down(e) {
    if (e.button || this.act) return;
    const { m, r } = this.pos(e), knob = e.target.closest?.('[data-knob]')?.dataset.knob, blocks = this.o.blocks(), step = this.o.step();
    const on = blocks.find((b) => b.id === this.sel), hit = r <= R ? at(blocks, m) : null;
    if (!knob && r > R) return;
    if (knob && on) this.act = { type: knob, base: blocks, b: on };
    else if (hit) this.act = { type: hit.id === this.sel ? 'move' : 'tap', base: blocks, b: hit };
    else {
      const g = gaps(blocks).find((x) => mod(m - x.s) < (mod(x.e - x.s) || DAY));
      if (!g) return;
      const G = mod(g.e - g.s) || DAY;
      this.act = { type: 'draw', g, G, from: mod(m - g.s), step };
      this.stretch(0);
    }
    this.act.last = m; this.act.sum = 0; this.act.moved = false;
    try { this.svg.setPointerCapture(e.pointerId); } catch { /* 이미 뗌 */ }
    e.preventDefault();
  }
  stretch(sum) {
    // 빈 시간 안에서만 늘어난다. 눈금에 맞춘다
    const { g, G, from, step } = this.act, snap = (v, f) => f((v + g.s) / step) * step - g.s;
    const a = Math.min(from, from + sum), b = Math.max(from, from + sum);
    const s = Math.max(0, snap(a, Math.floor)), e = Math.min(G, Math.max(snap(b, Math.ceil), s + Math.min(step, G - s)));
    this.range = { s: mod(g.s + s), e: mod(g.s + e) };
    this.sel = null; this.render();
  }
  move(e) {
    const A = this.act; if (!A) return;
    const { m, r } = this.pos(e); if (r < 40) return; // 한가운데는 방향이 흔들려서 무시
    let d = m - A.last; if (d > 720) d -= DAY; if (d < -720) d += DAY;
    A.sum += d; A.last = m;
    if (Math.abs(A.sum) > 6) A.moved = true;
    if (!A.moved) return;
    if (A.type === 'draw') return this.stretch(A.sum);
    if (A.type === 'tap') return;
    const step = this.o.step(), { b } = A, L = len(b), snap = (v) => Math.round(v / step) * step;
    let s = b.s, n = L;
    if (A.type === 'move') s = mod(snap(b.s + A.sum));
    else if (A.type === 'e') n = Math.min(DAY - step, Math.max(step, snap(b.s + L + A.sum) - b.s));
    else { n = Math.min(DAY - step, Math.max(step, b.s + L - snap(b.s + A.sum))); s = mod(b.s + L - n); }
    const key = `${s}/${n}`; if (key === A.key) return; A.key = key;
    this.o.preview(put(A.base, { ...b, s, e: mod(s + n) })); this.render(); this.o.tick();
  }
  up() {
    const A = this.act; this.act = null; if (!A) return;
    if (A.type === 'draw') return this.o.drawn(this.range);
    if (A.key) return this.o.commit(A.base);
    if (A.type === 'tap' || !A.moved) this.pick(A.type === 'move' ? null : A.b.id);
  }
}
export { uid };
