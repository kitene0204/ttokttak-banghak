// 계획표 계산만 모아 둔 곳 (화면과 상관없음, scripts/check.mjs로 검사)
import { ACT, TEMPLATES } from './acts.js';
export const DAY = 1440;
export const mod = (m) => ((m % DAY) + DAY) % DAY;
export const len = (b) => mod(b.e - b.s) || DAY;
export const uid = () => Math.random().toString(36).slice(2, 9);
export const has = (b, m) => mod(m - b.s) < len(b);
export const at = (blocks, m) => blocks.find((b) => has(b, m));
export const sorted = (blocks) => [...blocks].sort((a, b) => a.s - b.s);
export const nameOf = (b) => b.name || ACT[b.act].name;
export const emojiOf = (b) => b.emoji || ACT[b.act].emoji;
export const sayOf = (b) => (b.name || !ACT[b.act].say ? `${nameOf(b)} 시간이에요!` : ACT[b.act].say);

/** 새 조각을 놓는다. 겹치는 다른 조각은 겹친 만큼 잘린다. */
export function put(blocks, nb) {
  const L = len(nb);
  const out = [];
  for (const b of blocks) {
    if (b.id === nb.id) continue;
    const a = mod(b.s - nb.s);
    const end = a + len(b);
    const parts = [[Math.max(a, L), Math.min(end, DAY)], [DAY + L, end]].filter(([x, y]) => y > x);
    // 자정(기준점)을 지나며 나뉜 것이 아니라면 그대로 이어 붙인다
    parts.forEach(([x, y], i) => out.push({ ...b, id: i ? uid() : b.id, s: mod(nb.s + x), e: mod(nb.s + y) }));
  }
  out.push(nb);
  return sorted(out);
}

/** 비어 있는 시간들 [{s,e}] */
export function gaps(blocks) {
  if (!blocks.length) return [{ s: 0, e: 0 }];
  const list = sorted(blocks);
  const out = [];
  list.forEach((b, i) => {
    const next = list[(i + 1) % list.length];
    if (list.length === 1 ? len(b) < DAY : mod(next.s - b.e) > 0) out.push({ s: b.e, e: next.s });
  });
  return out;
}
/** 아침부터 살펴서 처음 나오는 빈 시간 */
export function firstGap(blocks, from = 420) {
  if (!blocks.length) return { s: from, e: from };
  return gaps(blocks).sort((a, b) => mod(a.s - from) - mod(b.s - from))[0] || null;
}

export function fmt(m) {
  m = mod(m);
  const h = Math.floor(m / 60), mm = m % 60;
  const tail = mm ? ` ${mm}분` : '';
  if (h === 0) return `밤 12시${tail}`;
  if (h === 12) return `낮 12시${tail}`;
  return `${h < 12 ? '오전' : '오후'} ${h % 12}시${tail}`;
}
export function dur(n) {
  const h = Math.floor(n / 60), m = n % 60;
  return [h && `${h}시간`, m && `${m}분`].filter(Boolean).join(' ') || '0분';
}

export function fromTemplate(season, id) {
  const t = TEMPLATES[season].find((x) => x.id === id);
  if (!t) return [];
  return sorted(t.rows.map(([act, s, e]) => ({ id: uid(), act, s: (s % 24) * 60, e: (e % 24) * 60, al: act !== 'rest' })));
}

const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
export const isYmd = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && ymd(parseYmd(s)) === s;

/** 방학 날짜의 첫 값. 아이가 우리 학교 날짜로 고친다. */
export function defaultDates(season, now = new Date()) {
  const y = now.getFullYear(), today = ymd(now), mo = now.getMonth() + 1;
  let from, to;
  if (season === 'summer') { const yy = mo > 8 ? y + 1 : y; from = `${yy}-07-25`; to = `${yy}-08-25`; }
  else { const yy = mo >= 3 ? y + 1 : y; from = `${yy - 1}-12-31`; to = `${yy}-02-28`; }
  return { from: today > from && today < to ? today : from, to };
}

export const WEEK = 0b0111110, END = 0b1000001; // 0번 칸이 일요일
export const isWeekend = (d) => d.getDay() === 0 || d.getDay() === 6;
export const blocksFor = (plan, date) => (!plan.same && isWeekend(date) ? plan.end : plan.week);
const dayBefore = (mask) => ((mask >> 1) | ((mask & 1) << 6)) & 127;

/** 서버에 맡길 알림 목록 */
export function alarmList(plan) {
  const sets = plan.same ? [[plan.week, 127]] : [[plan.week, WEEK], [plan.end, END]];
  return sets.flatMap(([blocks, mask]) => blocks.filter((b) => b.al).map((b) => {
    const m = b.s - plan.lead;
    return {
      minute: mod(m), days: m < 0 ? dayBefore(mask) : mask,
      title: `${emojiOf(b)} ${sayOf(b)}`.slice(0, 60),
      body: (plan.lead ? `${plan.lead}분 뒤에 시작해요. ` : '') + `${fmt(b.s)}부터 ${fmt(b.e)}까지`,
    };
  }));
}

/** 시간 묶음별 합계 */
export function totals(blocks) {
  const t = { sleep: 0, study: 0, move: 0, screen: 0, life: 0, free: 0 };
  for (const b of blocks) t[ACT[b.act].group] += len(b);
  t.empty = DAY - Object.values(t).reduce((a, b) => a + b, 0);
  return t;
}
export function advice(blocks) {
  const t = totals(blocks), out = [];
  const add = (ok, emoji, text) => out.push({ ok, emoji, text });
  if (t.sleep < 540) add(false, '😴', t.sleep ? `잠이 ${dur(t.sleep)}이에요. 초등학생은 9시간에서 12시간 자는 게 좋아요.` : '잠자는 시간이 없어요. 9시간 넘게 넣어 주세요.');
  else if (t.sleep > 720) add(false, '😴', `잠이 ${dur(t.sleep)}이에요. 조금 줄이면 놀 시간이 늘어나요.`);
  else add(true, '😴', `${dur(t.sleep)} 자요. 키가 쑥쑥 클 거예요.`);
  if (t.move < 60) add(false, '⚽', '몸을 움직이는 시간이 1시간보다 적어요. 운동이나 바깥 놀이를 넣어 보세요.');
  else add(true, '⚽', `${dur(t.move)} 동안 몸을 움직여요. 튼튼해지겠어요.`);
  if (t.screen > 120) add(false, '🎮', `게임·영상이 ${dur(t.screen)}이에요. 2시간 안쪽으로 줄여 보세요.`);
  else add(true, '🎮', t.screen ? `게임·영상은 ${dur(t.screen)}만. 눈이 덜 피곤해요.` : '게임·영상 시간이 없어요. 눈이 편안하겠어요.');
  if (!t.study) add(false, '✏️', '방학 숙제나 책 읽기를 30분이라도 넣어 보세요.');
  else if (t.study > 420) add(false, '✏️', `공부가 ${dur(t.study)}이에요. 지칠 수 있으니 쉬는 시간도 넣어요.`);
  else add(true, '✏️', `배우고 읽는 시간이 ${dur(t.study)}이에요.`);
  const meals = blocks.filter((b) => b.act === 'meal').length;
  if (meals < 3) add(false, '🍚', `밥 먹는 시간이 ${meals}번이에요. 하루 세 끼를 챙겨요.`);
  else add(true, '🍚', '하루 세 끼를 모두 챙겼어요.');
  return out;
}

// ── QR·링크로 옮기기 (QR이 성글도록 짧게 줄인다) ──
// 글자 순서가 곧 약속이라 바꾸지 말고 뒤에만 더한다
const CODE = ['swim', 'bug', 'melon', 'snow', 'sled', 'tangerine', 'sleep', 'wash', 'meal', 'homework', 'book', 'academy', 'sport', 'friend', 'game', 'art', 'music', 'help', 'family', 'rest', 'diary', 'custom'];
const n36 = (n, w) => n.toString(36).padStart(w, '0');
const txt = (s) => [...s].map((c) => n36(c.codePointAt(0), 4)).join('');
const untxt = (s) => (s.match(/.{4}/g) || []).map((x) => String.fromCodePoint(parseInt(x, 36))).join('');
const rowsOut = (bs) => bs.map((b) => n36(CODE.indexOf(b.act), 1) + n36(b.s / 5, 2) + n36(b.e / 5, 2) + (b.al ? 1 : 0) + (b.name || b.emoji ? `N${txt(b.name || '')}N${txt(b.emoji || '')}` : '')).join('-');
export function encodePlan(season, p) {
  return ['2', season === 'summer' ? 's' : 'w', p.step, p.from.replace(/-/g, ''), p.to.replace(/-/g, ''), p.lead, rowsOut(p.week), p.same ? 'X' : rowsOut(p.end), txt(p.who || ''), txt(p.vow || '')].join('_');
}
export const clip = (s, n) => [...String(s ?? '').replace(/[\u0000-\u001f]/g, ' ')].slice(0, n).join('');
/** 받은 글자를 하나하나 확인하며 되돌린다. 이상하면 null */
export function decodePlan(text) {
  try {
    const f = String(text).split('_');
    if (f.length !== 10 || f[0] !== '2' || !['s', 'w'].includes(f[1])) return null;
    const date = (s) => s.replace(/^(\d{4})(\d\d)(\d\d)$/, '$1-$2-$3'), from = date(f[3]), to = date(f[4]);
    if (!isYmd(from) || !isYmd(to) || from > to) return null;
    const read = (s) => {
      const rows = s ? s.split('-') : []; if (rows.length > 60) throw 0;
      return rows.reduce((acc, r) => {
        const m = r.match(/^([0-9a-z])([0-9a-z]{2})([0-9a-z]{2})([01])(?:N([0-9a-z]*)N([0-9a-z]*))?$/); if (!m) throw 0;
        const act = CODE[parseInt(m[1], 36)], s5 = parseInt(m[2], 36) * 5, e5 = parseInt(m[3], 36) * 5;
        if (!act || s5 >= DAY || e5 >= DAY) throw 0;
        const b = { id: uid(), act, s: s5, e: e5, al: m[4] === '1' };
        if (m[5]) b.name = clip(untxt(m[5]), 12);
        if (m[6]) b.emoji = clip(untxt(m[6]), 5);
        return put(acc, b);
      }, []);
    };
    const same = f[7] === 'X', step = +f[2], lead = +f[5];
    return {
      season: f[1] === 's' ? 'summer' : 'winter',
      plan: { step: [60, 30, 10].includes(step) ? step : 30, from, to, lead: [0, 5, 10].includes(lead) ? lead : 0, week: read(f[6]), end: same ? [] : read(f[7]), same, who: clip(untxt(f[8]), 8), vow: clip(untxt(f[9]), 40), push: false, sent: false },
    };
  } catch { return null; }
}

// ── 달력 파일 ──
const fold = (line) => {
  const out = []; let cur = '', n = 0;
  for (const ch of line) { const k = new TextEncoder().encode(ch).length; if (n + k > 72) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += k; }
  return [...out, cur].join('\r\n');
};
const escIcs = (s) => s.replace(/([\\;,])/g, '\\$1');
export function toIcs(plan, stamp = new Date()) {
  const names = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ttokttak-banghak//KO', 'CALSCALE:GREGORIAN'];
  const t = (d, m) => `${d.replace(/-/g, '')}T${pad(Math.floor(m / 60))}${pad(m % 60)}00`;
  const sets = plan.same ? [[plan.week, 127]] : [[plan.week, WEEK], [plan.end, END]];
  for (const [blocks, mask] of sets) {
    let day = plan.from;
    while (day <= plan.to && !((mask >> parseYmd(day).getDay()) & 1)) day = addDays(day, 1);
    if (day > plan.to) continue;
    for (const b of blocks.filter((x) => x.al)) {
      L.push('BEGIN:VEVENT', `UID:${b.id}-${mask}@ttokttak-banghak`, `DTSTAMP:${stamp.toISOString().replace(/[-:]|\.\d+/g, '')}`,
        `DTSTART:${t(day, b.s)}`, `DTEND:${t(b.s + len(b) >= DAY ? addDays(day, 1) : day, b.e)}`,
        `RRULE:FREQ=WEEKLY;BYDAY=${names.filter((_, i) => (mask >> i) & 1).join(',')};UNTIL=${t(plan.to, 1439)}`,
        `SUMMARY:${escIcs(`${emojiOf(b)} ${nameOf(b)}`)}`,
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escIcs(sayOf(b))}`, `TRIGGER:-PT${plan.lead}M`, 'END:VALARM', 'END:VEVENT');
    }
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}
