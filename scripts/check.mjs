// 자동 점검: node scripts/check.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ACTS, ACT, TEMPLATES } from '../js/acts.js';
import * as P from '../js/plan.js';
import { encrypt, vapid, b64u, unb64u } from '../supabase/functions/tt-push/index.ts';
const file = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const covered = (bs) => { const c = new Uint8Array(1440); for (const b of bs) for (let i = 0; i < P.len(b); i++) c[P.mod(b.s + i)]++; return c; };

// 할 일과 본보기
assert.equal(new Set(ACTS.map((a) => a.id)).size, ACTS.length, '할 일 중복');
const css = file('css/style.css');
for (const a of ACTS) { assert(a.name && a.emoji && (a.say || a.id === 'custom')); assert(css.includes(`--c-${a.color}:`), `색 없음 ${a.color}`); }
for (const s of ['summer', 'winter']) for (const t of TEMPLATES[s]) {
  const bs = P.fromTemplate(s, t.id);
  assert(covered(bs).every((n) => n === 1), `${s} ${t.id}: 빈 시간이나 겹침`);
  assert(bs.every((b) => !ACT[b.act].season || ACT[b.act].season === s), '다른 계절 할 일');
  assert(P.advice(bs).every((a) => a.ok), `${s} ${t.id}: ${P.advice(bs).filter((a) => !a.ok).map((a) => a.text)}`);
}
// 겹쳐 놓기: 아무렇게나 3만 번 놓아도 겹침이 없고 빈 시간 계산이 맞는가
for (let r = 0; r < 1000; r++) {
  let bs = [];
  for (let i = 0; i < 30; i++) {
    const s = 10 * Math.floor(Math.random() * 144), L = 10 * (1 + Math.floor(Math.random() * 143));
    const nb = { id: P.uid(), act: 'book', s, e: P.mod(s + L), al: true };
    bs = P.put(bs, nb);
    assert.deepEqual(bs.find((b) => b.id === nb.id), nb);
  }
  const c = covered(bs);
  assert(c.every((n) => n <= 1), '겹침');
  assert.equal(P.gaps(bs).reduce((n, g) => n + P.mod(g.e - g.s), 0), c.filter((n) => !n).length, '빈 시간');
}
// 글자
assert.equal(P.fmt(0), '밤 12시'); assert.equal(P.fmt(720), '낮 12시'); assert.equal(P.fmt(810), '오후 1시 30분');
assert.deepEqual(P.defaultDates('winter', new Date(2026, 11, 25)), { from: '2026-12-31', to: '2027-02-28' });
assert.deepEqual(P.defaultDates('winter', new Date(2027, 0, 9)), { from: '2027-01-09', to: '2027-02-28' });
assert.deepEqual(P.defaultDates('summer', new Date(2026, 11, 25)), { from: '2027-07-25', to: '2027-08-25' });
// 알림 요일: 토요일 0시의 5분 전은 금요일 23시 55분
const mk = (o) => ({ step: 30, from: '2026-12-31', to: '2027-01-31', lead: 0, week: [], end: [], same: false, ...o });
const [al] = P.alarmList(mk({ lead: 5, end: [{ id: 'a', act: 'sleep', s: 0, e: 540, al: true }] }));
assert.equal(al.minute, 1435); assert.equal(al.days, 0b1100000, '금·토');
// 옮기기
const plan = mk({ week: P.put(P.fromTemplate('winter', 'basic'), { id: 'z', act: 'custom', s: 600, e: 660, al: false, name: '강아지 산책 "<b>', emoji: '🐶' }), end: P.fromTemplate('winter', 'active'), who: '눈사람', vow: '일찍 일어나기' });
const strip = (bs) => bs.map(({ id, ...b }) => b);
const back = P.decodePlan(P.encodePlan('winter', plan));
assert.equal(back.season, 'winter'); assert.deepEqual(strip(back.plan.week), strip(plan.week)); assert.deepEqual(strip(back.plan.end), strip(plan.end)); assert.equal(back.plan.who, '눈사람');
for (const bad of ['', 'abc', '2_w_30_20261301_20270101_0__X__', '2_w_30_20261201_20270101_0_z00011_X__', '2_w_30_20261201_20270101_0_azz011_X__']) assert.equal(P.decodePlan(bad), null, bad);
assert.equal(P.decodePlan('2_w_30_20261201_20270101_0__X__').plan.week.length, 0);
for (const a of ACTS) { const q = P.decodePlan(P.encodePlan('summer', mk({ same: true, week: [{ id: 'q', act: a.id, s: 1435, e: 5, al: true }] }))).plan.week[0]; assert(q.act === a.id && q.s === 1435 && q.e === 5, a.id); }
assert(/^[A-Za-z0-9_-]+$/.test(P.encodePlan('winter', plan)));
const ics = P.toIcs(plan);
assert.equal(ics.match(/BEGIN:VEVENT/g).length, [...plan.week, ...plan.end].filter((b) => b.al).length);
assert(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75));
// 알림 잠금: 규격 문서(RFC 8291)의 예시와 한 글자도 다르지 않은가
{
  const pub = unb64u('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8');
  const jwk = { kty: 'EC', crv: 'P-256', x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33)), d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' };
  const alg = { name: 'ECDH', namedCurve: 'P-256' };
  const keys = { privateKey: await crypto.subtle.importKey('jwk', jwk, alg, true, ['deriveBits']), publicKey: await crypto.subtle.importKey('raw', pub, alg, true, []) };
  const got = await encrypt('When I grow up, I want to be a watermelon', 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg', { salt: unb64u('DGv6ra1nlYgDCS1FRnbzlw'), keys });
  assert.equal(b64u(got), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const v = await vapid(await crypto.subtle.exportKey('jwk', k.privateKey), 'https://fcm.googleapis.com/fcm/send/x');
  const [h, p, s] = v.match(/t=([^,]+)/)[1].split('.');
  assert(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k.publicKey, unb64u(s), new TextEncoder().encode(`${h}.${p}`)), '서명');
}
// 색: 변수 밖에 적은 색이 없는가, 글자가 잘 보이는가
const theme = css.slice(css.indexOf('/* 색 시작 */'), css.indexOf('/* 색 끝 */'));
const hex = /#[0-9a-f]{3,8}\b(?=[\s;,)'"`])|\b(rgb|hsl)a?\(/gi;
assert.deepEqual(css.replace(theme, '').match(hex), null, 'css에 직접 적은 색');
for (const f of readdirSync(new URL('../js', import.meta.url))) assert.deepEqual(file(`js/${f}`).match(hex), null, `${f}에 직접 적은 색`);
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const rules = [...theme.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, sel, body]) => [sel.replace(/\/\*.*?\*\//gs, '').trim(), Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]))]);
const base = rules[0][1];
const themes = rules.filter(([, v]) => v['--color-bg']);
assert.equal(themes.length, 4, '색 묶음 4개');
for (const [sel, v] of themes) {
  const t = { ...base, ...v };
  for (const [f, b] of [['ink', 'bg'], ['ink', 'paper'], ['sub', 'bg'], ['sub', 'paper'], ['accent', 'paper'], ['accent', 'bg'], ['accent-ink', 'accent'], ['ink', 'soft'], ['sub', 'soft']]) {
    const r = ratio(t[`--color-${f}`], t[`--color-${b}`]); assert(r >= 4.5, `${sel} ${f}/${b} ${r.toFixed(2)}`);
  }
}
for (const [k, v] of Object.entries(base)) if (k.startsWith('--c-')) assert(ratio(base['--on-crayon'], v) >= 4.5, `크레용 ${k}`);
console.log('모두 통과');
// 때깔 색 조합 34개: 밝은·어두운 화면 모두에서 글자가 잘 보이는가
{
  const { PALS, FONTS, CRAYONS, themeOf, ratio: rr } = await import('../js/looks.js');
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  assert.equal(PALS.length, 34); assert.equal(FONTS.length, 39); assert.equal(new Set(FONTS.map((f) => f.id)).size, 39);
  for (const a of ACTS) assert(CRAYONS.includes(a.color), a.color);
  for (const p of PALS) for (const dark of [false, true]) {
    const t = themeOf(p, dark), q = (a, b) => rr(rgb(t[a]), rgb(t[b]));
    for (const f of ['ink', 'sub', 'accent']) for (const b of ['bg', 'paper', 'soft']) assert(q(`--color-${f}`, `--color-${b}`) >= 4.45, `${p.name} ${dark} ${f}/${b}`);
    assert(q('--color-accent-ink', '--color-accent') >= 4.45, `${p.name} 버튼 글자`); assert(q('--color-paper', '--color-sub') >= 4.45);
    for (const k of CRAYONS) assert(q('--on-crayon', `--c-${k}`) >= 4.45, `${p.name} ${k}`);
  }
  if (process.argv.includes('--net')) { // 글꼴 주소가 살아 있고 이름이 맞는가
    const bad = (await Promise.all(FONTS.map(async (f) => { const r = await fetch(f.url), t = await r.text(); return r.ok && t.includes(f.family) ? '' : `${f.name} ${r.status}`; }))).filter(Boolean);
    assert.deepEqual(bad, []); console.log('글꼴 39종 주소 확인');
  }
  console.log('색 조합 통과');
}
