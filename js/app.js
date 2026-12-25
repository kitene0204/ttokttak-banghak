import { ACTS, ACT, TEMPLATES, EMOJIS } from './acts.js';
import * as P from './plan.js';
import { Dial, draw, esc } from './dial.js';
import { FONTS, FCATS, PALS, PCATS, CRAYONS, themeOf } from './looks.js';
import { S, save, newPlan, rpc, cleanCode } from './store.js';
import * as A from './alarm.js';
import { play, speak, confetti } from './sound.js';
import { SITE } from './config.js';

export const $ = (s, r = document) => r.querySelector(s);
const root = document.documentElement, main = $('#main'), dlg = $('#dlg');
const SN = { summer: '여름방학', winter: '겨울방학' };
let screen = 'home', dayKey = 'week', dial = null, range = null, undo = [], acts = {}, fcat = '둥근', pcat = '파스텔';
const plan = () => S.plans[S.season];
const blocks = () => plan()[plan().same ? 'week' : dayKey];
const setBlocks = (b) => { plan()[plan().same ? 'week' : dayKey] = b; };
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const running = (p, day = P.ymd(new Date())) => p && day >= p.from && day <= p.to;
const mini = (season, b) => `<svg class="dial" viewBox="70 70 860 860" aria-hidden="true">${draw({ blocks: b, season, mini: true })}</svg>`;

// ── 알려 주는 말 ──
let toastT;
export function toast(msg, ms = 3200) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
/** 창 띄우기. on: {버튼이름: 할 일} */
export function open(html, on = {}, big = false) { acts = on; dlg.className = big ? 'big' : ''; dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
export const close = () => dlg.close();
dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
export function ask(title, text, yes, fn) {
  open(`<h2>${title}</h2><p class="lead" style="margin-bottom:0">${text}</p><div class="btns"><button class="btn" data-do="close">그만두기</button><button class="btn main" data-do="yes">${yes}</button></div>`, { yes: () => { close(); fn(); } });
}

// ── 글꼴·색 입히기 ──
const linked = new Set();
function loadFont(f) { if (linked.has(f.id)) return; linked.add(f.id); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = f.url; document.head.append(l); }
const VARS = ['bg', 'paper', 'soft', 'ink', 'accent', 'accent-ink', 'sub', 'line'].map((k) => `--color-${k}`).concat('--on-crayon', CRAYONS.map((k) => `--c-${k}`));
export function dress(season = S.season || 'winter') {
  const pal = PALS.find((p) => p.id === S.pal), f = FONTS.find((x) => x.id === S.font) || FONTS[0];
  root.dataset.season = season; root.dataset.theme = S.dark ? 'dark' : 'light';
  VARS.forEach((v) => root.style.removeProperty(v));
  if (pal) for (const [k, v] of Object.entries(themeOf(pal, S.dark))) root.style.setProperty(k, v);
  loadFont(f); root.style.setProperty('--font-body', `'${f.family}','Pretendard','Apple SD Gothic Neo','Malgun Gothic',sans-serif`);
  $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--color-bg').trim();
  for (const [k, on] of [['sound', S.sound], ['voice', S.voice], ['dark', S.dark]]) $(`.tool[data-do=${k}]`).setAttribute('aria-pressed', on);
}

// ── 고친 것 저장하고, 켜 둔 곳(알림·선생님)에도 다시 맡기기 ──
let syncT;
export function changed() {
  if (!save()) toast('이 기기에 저장하지 못했어요. 저장 공간이나 비공개 창인지 확인해 주세요.');
  const p = plan(); if (!p || !(p.push || p.sent)) return;
  p.dirty = true; save(); clearTimeout(syncT); syncT = setTimeout(sync, 1500);
}
async function sync(loud = true) {
  for (const [season, p] of Object.entries(S.plans)) {
    if (!p.dirty) continue;
    try {
      if (p.push && p.to >= P.ymd(new Date())) { if (!(await A.refresh(p))) { p.push = false; if (screen === 'alarm') render(); toast('이 기기의 알림이 꺼져 있어요. 알림 화면에서 다시 켜 주세요.'); } }
      if (p.sent) await submit(season, p);
      p.dirty = false; save();
    } catch { if (loud) toast('바뀐 계획을 아직 못 보냈어요. 인터넷이 되면 다시 보낼게요.'); }
  }
}
addEventListener('online', () => sync());
const submit = (season, p) => rpc('tt_submit', { p_code: S.code, p_season: season, p_who: p.who, p_key: S.key, p_data: P.encodePlan(season, p) });

// ── 화면 ──
const V = {};
export function go(v, push = true) {
  if (v !== 'home' && v !== 'teacher' && v !== 'start' && !plan()) v = 'home';
  if (dlg.open) close();
  screen = v; if (push) history.pushState({ v, season: S.season }, '', '/'); render(); scrollTo(0, 0);
}
addEventListener('popstate', (e) => { if (e.state?.season) S.season = e.state.season; go(e.state?.v || 'home', false); });
export function render() {
  dial = null; range = null;
  const nav = $('nav.steps'); nav.hidden = !['make', 'look', 'alarm', 'today', 'send'].includes(screen);
  nav.querySelectorAll('button').forEach((b) => (b.dataset.v === screen ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  document.title = `${{ make: '만들기 — ', look: '살펴보기 — ', alarm: '알림 — ', today: '오늘 — ', send: '인쇄·보내기 — ', teacher: '선생님 화면 — ' }[screen] || ''}똑딱방학`;
  V[screen]();
}

V.home = () => {
  dress(S.season || ([6, 7, 8].includes(new Date().getMonth() + 1) ? 'summer' : 'winter'));
  const mo = new Date().getMonth() + 1, order = mo >= 4 && mo <= 9 ? ['summer', 'winter'] : ['winter', 'summer'];
  main.innerHTML = `<h1>하루를 그리면, 폰이 때맞춰 알려 줘요</h1>
    <p class="lead" style="margin-bottom:0">어느 방학 계획표를 만들까요?</p>
    <div class="doors">${order.map((s) => {
      const p = S.plans[s];
      return `<button type="button" class="door" data-do="season" data-v="${s}" ${S.pal ? '' : `data-season="${s}" data-theme="${S.dark ? 'dark' : 'light'}"`}>${mini(s, p ? p.week : P.fromTemplate(s, 'basic'))}
        <span><b>${SN[s]}</b><span>${p ? (running(p) ? '방학 중이에요. 오늘 할 일 보기' : '내가 만든 계획표 열기') : s === 'summer' ? '낮이 길어요. 물놀이와 곤충 관찰' : '밤이 길어요. 눈놀이와 썰매'}</span></span></button>`;
    }).join('')}</div>
    <div class="btns"><button class="btn" data-do="paste">받은 계획표 가져오기</button><button class="btn" data-do="teacher">선생님 화면</button></div>`;
};

V.start = () => {
  dress();
  const step = V.step || 30;
  main.innerHTML = `<h1>${SN[S.season]}, 어떤 하루로 시작할까요?</h1><p class="lead">고른 다음에 마음대로 바꿀 수 있어요.</p>
    <div class="stack"><section class="stack"><h2>시간 칸</h2><div class="pick" role="group">${[[60, '1시간씩 (쉬워요)'], [30, '30분씩'], [10, '10분씩 (꼼꼼하게)']].map(([n, t]) => `<button data-do="step" data-v="${n}" aria-pressed="${n === step}">${t}</button>`).join('')}</div></section>
    <div class="doors" style="margin:0">${TEMPLATES[S.season].map((t) => `<button class="door" data-do="tpl" data-v="${t.id}">${mini(S.season, P.fromTemplate(S.season, t.id))}<span><b>${t.name}</b><span>${t.tip}</span></span></button>`).join('')}</div>
    <button class="btn wide" data-do="tpl" data-v="">빈 시계에서 내가 다 정하기</button></div>`;
};

const dayTabs = () => (plan().same ? '' : `<div class="pick" role="group" aria-label="요일">${[['week', '평일'], ['end', '주말']].map(([k, t]) => `<button data-do="day" data-v="${k}" aria-pressed="${dayKey === k}">${t}</button>`).join('')}</div>`);
const chip = (b) => `<span class="chip" style="background:var(--c-${ACT[b.act].color})">${esc(P.emojiOf(b))}</span>`;

V.make = () => {
  dress();
  main.innerHTML = `<div class="between" style="flex-wrap:wrap;margin-bottom:8px"><h1>${SN[S.season]} 하루 그리기</h1><div class="btns">${dayTabs()}</div></div>
    <div class="work"><section class="side"><div class="paper"><svg class="dial edit" viewBox="20 20 960 960" role="group" aria-label="하루 시계"></svg></div>
      <div class="under"><button class="btn" data-do="undo">↩️ 되돌리기</button><button class="btn" data-do="clear">🧽 모두 지우기</button><button class="btn" data-do="read">🗣️ 읽어 주기</button></div></section>
      <section class="stack" id="panel"></section></div>`;
  dial = new Dial($('.dial.edit'), {
    season: S.season, blocks, step: () => plan().step, tick: () => play('tick'),
    select: () => { range = null; panel(); if (dial.sel) play('pop'); },
    drawn: (r) => { range = r; panel(); play('pop'); if (innerWidth < 960) $('#panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); },
    preview: (b) => { setBlocks(b); panel(); }, commit: (before) => { remember(before); changed(); },
  });
  panel();
};
const remember = (b) => { undo.push([S.season, dayKey, plan().same, b]); if (undo.length > 40) undo.shift(); };
function edit(next) { remember(blocks()); setBlocks(next); changed(); dial.render(); panel(); }

function panel() {
  const box = $('#panel'); if (!box) return;
  const b = blocks().find((x) => x.id === dial.sel), season = S.season;
  const rows = [...blocks()].sort((x, y) => P.mod(x.s - 240) - P.mod(y.s - 240));
  const act = document.activeElement, keep = box.contains(act) ? [act.dataset.do, act.dataset.v] : null;
  box.innerHTML = `${b ? `<div class="box edit-bar stack"><div class="between"><h2>${esc(P.emojiOf(b))} ${esc(P.nameOf(b))}</h2><button class="btn" data-do="unsel">다 했어요</button></div>
      ${[['s', '시작', b.s], ['e', '끝', b.e]].map(([k, t, m]) => `<div class="step-row"><span>${t}</span><button class="btn" data-do="nudge" data-v="${k}-" aria-label="${t} 시간 앞으로">−</button><b>${P.fmt(m)}</b><button class="btn" data-do="nudge" data-v="${k}+" aria-label="${t} 시간 뒤로">＋</button></div>`).join('')}
      <div class="between"><span>${P.dur(P.len(b))} 동안</span><span class="btns"><button class="btn" data-do="rename">✏️ 이름</button><button class="btn" data-do="del">🗑️ 빼기</button></span></div></div>` : ''}
    <div class="stack" style="gap:10px"><h2>${range ? `${P.fmt(range.s)}부터 ${P.fmt(range.e)}까지 뭐 할까요?` : b ? '다른 일 더 넣기' : '할 일을 누르면 시계에 들어가요'}</h2>
      ${range || b ? '' : '<p class="dim">시계의 빈 곳을 끌면 원하는 시간에 넣을 수 있어요. 색칠한 조각을 누르면 시간을 고칠 수 있어요.</p>'}
      <div class="acts">${ACTS.filter((a) => !a.season || a.season === season).map((a) => `<button class="act" data-do="add" data-v="${a.id}" style="background:var(--c-${a.color})"><i>${a.emoji}</i>${a.name}</button>`).join('')}</div></div>
    ${rows.length ? `<div class="stack" style="gap:8px"><h2>나의 시간표</h2><ul class="rows">${rows.map((x) => `<li><button class="row${x.id === dial.sel ? ' now' : ''}" data-do="sel" data-v="${x.id}">${chip(x)}<span class="t"><span class="nm">${esc(P.nameOf(x))}</span><small>${P.fmt(x.s)}부터 ${P.fmt(x.e)}까지</small></span></button></li>`).join('')}</ul></div>` : ''}
    <div class="box between"><span>주말은 다르게 짤래요</span><button class="toggle" role="switch" aria-checked="${!plan().same}" aria-label="주말은 다르게 짜기" data-do="same"></button></div>
    <button class="btn main wide" data-do="go" data-v="look">다 그렸으면 살펴보기</button>`;
  if (keep) [...box.querySelectorAll('[data-do]')].find((x) => x.dataset.do === keep[0] && x.dataset.v === keep[1])?.focus({ preventScroll: true });
}
function add(id, name, emoji) {
  const step = plan().step, a = ACT[id];
  let s, e;
  if (range) ({ s, e } = range);
  else {
    const g = P.firstGap(blocks());
    if (!g) { play('off'); return toast('빈 시간이 없어요. 시계에서 조각 하나를 줄이거나 빼 보세요.'); }
    const want = Math.max(step, Math.round(a.dur / step) * step), room = P.mod(g.e - g.s) || P.DAY;
    s = id === 'sleep' && !blocks().length ? 1320 : g.s; e = P.mod(s + Math.min(want, room));
  }
  const b = { id: P.uid(), act: id, s, e, al: id !== 'rest' };
  if (name) b.name = name; if (emoji) b.emoji = emoji;
  range = null; dial.range = null; dial.sel = b.id; play('pop');
  edit(P.put(blocks(), b));
}
function askName(title, name, emoji, done) {
  let pick = emoji;
  const list = EMOJIS.includes(emoji) ? EMOJIS : [emoji, ...EMOJIS];
  open(`<h2>${title}</h2><div class="stack" style="margin-top:14px"><label class="field">무엇을 하나요?<input type="text" id="nm" maxlength="12" value="${esc(name)}" placeholder="예: 강아지 산책" autocomplete="off"></label>
    <div class="emo" role="group" aria-label="그림 고르기">${list.map((x) => `<button data-do="emo" data-v="${x}" aria-pressed="${x === pick}">${x}</button>`).join('')}</div></div>
    <div class="btns"><button class="btn" data-do="close">그만두기</button><button class="btn main" data-do="ok">넣기</button></div>`, {
    emo: (v, el) => { pick = v; dlg.querySelectorAll('.emo button').forEach((x) => x.setAttribute('aria-pressed', x === el)); },
    ok: () => { const n = P.clip($('#nm').value.trim(), 12); if (!n) { $('#nm').focus(); return toast('무엇을 하는지 적어 주세요.'); } close(); done(n, pick); },
  });
}

V.look = () => {
  dress();
  const b = blocks(), t = P.totals(b), ad = P.advice(b), good = ad.filter((a) => a.ok).length;
  const sums = [['sleep', '😴 잠', 'sleep'], ['study', '✏️ 배움', 'study'], ['move', '⚽ 몸 놀이', 'move'], ['screen', '🎮 화면', 'play'], ['life', '🍚 생활', 'meal'], ['free', '🎨 자유', 'art'], ['empty', '⬜ 빈 시간', 'rest']];
  main.innerHTML = `<div class="between" style="flex-wrap:wrap"><h1>${good === ad.length ? '균형 잡힌 하루예요!' : '내 하루, 골고루 짰을까요?'}</h1>${dayTabs()}</div><p class="lead">꼭 고쳐야 하는 건 아니에요. 읽어 보고 내가 정해요.</p>
    <div class="work"><section class="stack"><ul class="rows">${ad.map((a) => `<li class="row"><span class="chip">${a.emoji}</span><span class="t">${a.text}</span><span aria-label="${a.ok ? '좋아요' : '살펴봐요'}">${a.ok ? '👍' : '💡'}</span></li>`).join('')}</ul></section>
    <section class="box sums"><h2>하루 24시간을 더해 보면</h2>${sums.map(([k, n, c]) => `<div class="sum"><span>${n}</span><span class="bar"><i style="width:${(t[k] / 14.4).toFixed(1)}%;--k:var(--c-${c})"></i></span><b>${P.dur(t[k])}</b></div>`).join('')}</section></div>
    <div class="btns" style="margin-top:20px"><button class="btn" data-do="go" data-v="make">다시 고치기</button><button class="btn main" data-do="go" data-v="alarm">알림 정하러 가기</button></div>`;
  if (good === ad.length && V.cheered !== S.season) { V.cheered = S.season; play('cheer'); confetti(); }
};

const HELP = {
  inapp: ['카카오톡 같은 앱 안에서는 알림을 켤 수 없어요', '아래 버튼으로 크롬이나 사파리에서 다시 열어 주세요. 만든 계획표도 함께 옮겨 가요.'],
  ios: ['아이폰은 홈 화면에 먼저 담아요', '1. 사파리 아래쪽 공유 버튼(네모에 화살표)을 눌러요.<br>2. “홈 화면에 추가”를 눌러요.<br>3. 홈 화면에 생긴 똑딱방학을 열고, 다시 이 화면에서 알림을 켜요.<br><br>새로 연 앱에 계획표가 없으면 아래 “계획표 주소 복사”를 누른 뒤, 그 앱의 첫 화면에서 “받은 계획표 가져오기”에 붙여 넣어요.'],
  none: ['이 기기는 알림을 받을 수 없어요', '크롬이나 엣지로 열어 보세요. 아니면 “인쇄·보내기”에서 계획표를 폰으로 옮기거나 아래 달력 파일을 쓰세요.'],
  denied: ['알림이 막혀 있어요', '주소창 왼쪽 그림을 누르고 “권한 → 알림 → 허용”으로 바꾼 다음 이 화면을 다시 열어 주세요.'],
};
V.alarm = () => {
  dress();
  const p = plan(), st = A.status(), all = [...p.week.map((b) => [b, p.same ? '' : '평일 ']), ...(p.same ? [] : p.end.map((b) => [b, '주말 ']))];
  main.innerHTML = `<h1>${p.push ? '알림이 켜져 있어요' : '때가 되면 폰이 알려 줄게요'}</h1><p class="lead">${p.push ? '앱을 닫아 둬도 와요. 계획을 고치면 알림도 따라 바뀌어요.' : '방학 날짜와 알림 받을 일을 정하고 켜요.'}</p>
    <div class="work"><section class="stack">
      <div class="box stack"><h2>우리 학교 방학 날짜</h2><div class="two"><label class="field">시작하는 날<input type="date" data-in="from" value="${p.from}"></label><label class="field">끝나는 날<input type="date" data-in="to" value="${p.to}"></label></div></div>
      <div class="box stack"><h2>언제 알려 줄까요?</h2><div class="pick" role="group">${[[0, '딱 그 시간에'], [5, '5분 전에'], [10, '10분 전에']].map(([n, t]) => `<button data-do="lead" data-v="${n}" aria-pressed="${p.lead === n}">${t}</button>`).join('')}</div></div>
      <div class="box stack">${st === 'ok' ? (p.push ? `<h2>이 기기로 알림이 와요</h2><div class="btns"><button class="btn main" data-do="test">시험 알림 받아 보기</button><button class="btn" data-do="off">알림 끄기</button></div>` : `<h2>이 기기에서 알림 받기</h2><p class="dim">누르면 “알림을 허용할까요?” 하고 물어봐요. 허용을 눌러 주세요. 시간표와 이 기기의 알림 주소만 저장하고, 이름은 보내지 않아요.</p><button class="btn main wide" data-do="on">⏰ 알림 켜기</button>`)
        : `<h2>${HELP[st][0]}</h2><p>${HELP[st][1]}</p><div class="btns">${st === 'inapp' ? '<button class="btn main" data-do="outside">다른 브라우저로 열기</button>' : ''}${st === 'inapp' || st === 'ios' ? '<button class="btn" data-do="copy">계획표 주소 복사</button>' : ''}</div>`}</div>
      <div class="note stack" style="gap:10px"><p>알림이 안 되는 기기라면 달력 앱을 써요. 파일을 열어 추가하면 달력이 대신 알려 줘요.</p><button class="btn" data-do="ics">📅 달력 파일 받기</button></div></section>
    <section class="stack"><h2>무엇을 알려 줄까요?</h2>${all.length ? `<ul class="rows">${all.map(([b, d]) => `<li class="row">${chip(b)}<span class="t">${esc(P.nameOf(b))}<small>${d}${P.fmt(b.s)}</small></span><button class="toggle" role="switch" aria-checked="${b.al}" aria-label="${esc(P.nameOf(b))} 알림" data-do="al" data-v="${b.id}"></button></li>`).join('')}</ul>` : '<p>아직 할 일이 없어요.</p><button class="btn" data-do="go" data-v="make">할 일 넣으러 가기</button>'}</section></div>`;
  // 아이폰은 이 주소 그대로 홈 화면에 담기므로 계획표를 주소에 실어 둔다
  if (st === 'ios') history.replaceState(history.state, '', `/#p=${P.encodePlan(S.season, p)}`);
};

const todo = (b) => b.filter((x) => x.act !== 'sleep');
const doneOf = (day) => S.done[`${S.season}|${day}`] || [];
const rate = (day) => { const t = todo(P.blocksFor(plan(), P.parseYmd(day))), d = doneOf(day); return t.length ? t.filter((b) => d.includes(b.id)).length / t.length : 0; };
V.today = () => {
  dress();
  const p = plan(), d = new Date(), day = P.ymd(d), b = P.blocksFor(p, d), m = nowMin(), cur = P.at(b, m), ds = doneOf(day), on = running(p);
  const next = [...b].sort((x, y) => P.mod(x.s - m) - P.mod(y.s - m)).find((x) => x !== cur), left = cur ? P.mod(cur.e - m) : 0;
  const days = []; for (let x = p.from; x <= p.to && days.length < 125; x = P.addDays(x, 1)) days.push(x);
  const list = [...todo(b)].sort((x, y) => P.mod(x.s - 240) - P.mod(y.s - 240)), n = days.indexOf(day);
  main.innerHTML = `<h1>${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일</h1><p class="lead">${on ? `방학 ${n + 1}일째, ${days.length - n - 1 ? `${days.length - n - 1}일 남았어요.` : '오늘이 마지막 날이에요.'}` : day < p.from ? `방학까지 ${Math.round((P.parseYmd(p.from) - P.parseYmd(day)) / 864e5)}일 남았어요. 미리 해 봐도 좋아요.` : '방학이 끝났어요. 정말 애썼어요!'}</p>
    <div class="work"><section class="stack"><div class="box now-card" aria-live="polite">${cur ? `<div class="big">${esc(P.emojiOf(cur))}</div><h2>${esc(P.sayOf(cur))}</h2><div class="bar" aria-hidden="true"><i style="width:${(100 - (left / P.len(cur)) * 100).toFixed(1)}%"></i></div><p>${P.fmt(cur.e)}까지, ${P.dur(left)} 남았어요</p>` : '<div class="big">🍃</div><h2>지금은 비어 있는 시간이에요</h2><p>하고 싶은 걸 해요.</p>'}${next ? `<p class="dim">다음은 ${P.fmt(next.s)} ${esc(P.nameOf(next))}</p>` : ''}</div>
      <div class="paper"><svg class="dial" viewBox="20 20 960 960" role="img" aria-label="오늘 시계">${draw({ blocks: b, season: S.season, now: m })}</svg></div></section>
    <section class="stack"><div class="between"><h2>오늘 할 일</h2><span>${list.filter((x) => ds.includes(x.id)).length} / ${list.length}</span></div>
      <ul class="rows">${list.map((x) => `<li class="row${x === cur ? ' now' : ''}${ds.includes(x.id) ? ' done' : ''}">${chip(x)}<span class="t"><span class="nm">${esc(P.nameOf(x))}</span><small>${P.fmt(x.s)}부터</small></span><button class="stamp" data-do="done" data-v="${x.id}" aria-pressed="${ds.includes(x.id)}">${ds.includes(x.id) ? '했어요' : '하기'}</button></li>`).join('')}</ul>
      <div class="box stack"><h2>방학 도장판</h2><p class="dim">하루 할 일을 열 개 중 여덟 개쯤 하면 도장이 찍혀요.</p><div class="stamps">${days.map((x) => { const r = rate(x); return `<div class="${r >= 0.8 ? 'full' : r > 0 ? 'some' : ''}${x === day ? ' today' : ''}" title="${x}">${r >= 0.8 ? '★' : +x.slice(8)}</div>`; }).join('')}</div></div></section></div>`;
};

const link = () => `${location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? SITE : `${location.origin}/`}#p=${P.encodePlan(S.season, plan())}`;
export function qrSvg(text) {
  const q = window.qrcode(0, 'L'); q.addData(text); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg class="qr" viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="QR 코드"><path d="${d}"/></svg>`;
}
const posters = async () => {
  const { poster } = await import('./poster.js'), p = plan(), o = { season: S.season, plan: p, look: S };
  return p.same ? [await poster({ ...o, blocks: p.week, dayName: '' })] : [await poster({ ...o, blocks: p.week, dayName: '평일' }), await poster({ ...o, blocks: p.end, dayName: '주말' })];
};
let posterRun = 0;
async function preview() {
  const run = ++posterRun, cs = await posters();
  const box = $('#posters'); if (run !== posterRun || !box) return;
  cs.forEach((c, i) => { c.className = 'poster'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `인쇄할 계획표 ${i + 1}쪽`); }); box.replaceChildren(...cs);
}
V.send = () => {
  dress();
  const p = plan(); let qr; try { qr = qrSvg(link()); } catch { qr = '<p>계획이 길어서 QR로 못 만들어요. 주소를 복사해 주세요.</p>'; }
  main.innerHTML = `<h1>벽에 붙이고, 폰에 담아요</h1><p class="lead">별명과 다짐을 적으면 종이에 함께 나와요.</p>
    <div class="work"><section class="stack"><div class="box two"><label class="field">별명이나 번호<input type="text" data-in="who" maxlength="8" value="${esc(p.who)}" placeholder="예: 7번" autocomplete="off"></label><label class="field">나의 다짐<input type="text" data-in="vow" maxlength="40" value="${esc(p.vow)}" placeholder="예: 매일 책 20쪽" autocomplete="off"></label></div>
      <div class="btns"><button class="btn main" data-do="print">🖨️ A4로 인쇄하기</button><button class="btn" data-do="png">🖼️ 그림으로 저장</button><button class="btn" data-do="looks">🎨 글꼴·색 바꾸기</button></div>
      <div id="posters" class="stack"><p class="dim">종이 그림을 그리는 중이에요…</p></div></section>
    <section class="stack"><div class="box stack"><h2>선생님께 보내기</h2>${p.sent ? `<p>선생님이 내 계획표를 볼 수 있어요. 고치면 새것으로 바뀌어요.</p><button class="btn" data-do="unsend">보낸 것 거두기</button>`
      : `<p class="dim">별명(번호), 다짐, 계획표가 선생님 화면에 보여요. 진짜 이름은 적지 않아요.</p><label class="field">반 코드<input type="text" id="code" maxlength="6" value="${esc(S.code)}" placeholder="선생님이 알려 준 글자 6개" autocomplete="off" autocapitalize="characters"></label><button class="btn main" data-do="submit">선생님께 보내기</button>`}</div>
      <div class="box stack" style="justify-items:center;text-align:center"><h2>폰으로 옮기기</h2><p>폰 카메라로 비추면 이 계획표가 폰에 열려요.</p>${qr}<button class="btn" data-do="copy">계획표 주소 복사</button></div></section></div>`;
  preview();
};
V.teacher = () => { dress(); main.innerHTML = '<p>여는 중이에요…</p>'; import('./teacher.js').then((t) => screen === 'teacher' && t.show(main)); };

// ── 글꼴·색 고르기 창 ──
let seen;
function looks() {
  const tab = (list, cur, d) => `<div class="pick" role="group">${list.map((c) => `<button data-do="${d}" data-v="${c}" aria-pressed="${c === cur}">${c}</button>`).join('')}</div>`;
  const top = dlg.open ? dlg.scrollTop : 0;
  open(`<div class="between"><h2>나만의 글꼴과 색</h2><button class="btn" data-do="close">다 골랐어요</button></div>
    <div class="stack" style="margin-top:14px"><h3>색 조합</h3>${tab(PCATS, pcat, 'pcat')}
    <div class="fonts"><button class="card" data-do="pal" data-v="" aria-pressed="${!S.pal}">방학 기본 색<span class="swatch">${['sleep', 'meal', 'study', 'move'].map((k) => `<i data-c="${k}"></i>`).join('')}</span></button>${PALS.filter((p) => p.cat === pcat).map((p) => `<button class="card" data-do="pal" data-v="${p.id}" aria-pressed="${S.pal === p.id}">${p.name}<span class="swatch">${p.colors.map((c) => `<i style="background:${c}"></i>`).join('')}</span></button>`).join('')}</div>
    <h3>글꼴</h3>${tab(FCATS, fcat, 'fcat')}
    <div class="fonts">${FONTS.filter((f) => f.cat === fcat).map((f) => `<button class="card" data-do="font" data-v="${f.id}" aria-pressed="${S.font === f.id}"><small>${f.name}</small><span class="smp" style="font-family:'${f.family}','Pretendard',sans-serif">신나는 방학 123</span></button>`).join('')}</div></div>`, {
    pcat: (v) => { pcat = v; looks(); }, fcat: (v) => { fcat = v; looks(); },
    pal: (v) => { S.pal = v; const p = PALS.find((x) => x.id === v); if (p) S.dark = p.cat === '다크'; play('pop'); restyle(); looks(); },
    font: (v) => { S.font = v; play('pop'); restyle(); looks(); },
  }, true);
  dlg.scrollTop = top;
  dlg.querySelectorAll('[data-c]').forEach((i) => { i.style.background = S.pal ? 'var(--color-line)' : `var(--c-${i.dataset.c})`; });
  // 눈에 보이는 글꼴만 내려받는다 (폰 데이터 아끼기)
  seen?.disconnect(); seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) loadFont(FONTS.find((f) => f.id === e.target.dataset.v)); }), { root: dlg });
  dlg.querySelectorAll('[data-do=font]').forEach((x) => seen.observe(x));
}
function restyle() { save(); if (screen === 'home') render(); else dress(); if (screen === 'send') preview(); }

// ── 받은 계획표 ──
function receive(text, auto) {
  const raw = (String(text).match(/#p=([\w-]+)/) || [, String(text).trim()])[1], got = P.decodePlan(raw);
  if (!got) { if (!auto) toast('계획표 주소가 아니에요. 처음부터 끝까지 복사했는지 봐 주세요.'); return false; }
  const old = S.plans[got.season];
  const put = () => {
    if (old?.push) A.turnOff().catch(() => {});
    S.plans[got.season] = got.plan; S.season = got.season; S.got = raw; save(); play('cheer');
    go(A.installed() || A.inApp ? 'alarm' : 'today'); toast(`${SN[got.season]} 계획표를 받았어요.`);
  };
  if (auto && S.got === raw && old) return false;
  if (!old) put();
  else ask(`${SN[got.season]} 계획표를 바꿀까요?`, '이 기기에 이미 만든 계획표가 있어요. 받은 것으로 바꾸면 지금 것은 사라져요.', '받은 것으로 바꾸기', put);
  return true;
}
async function copy(t, ok) { try { await navigator.clipboard.writeText(t); toast(ok); } catch { open(`<h2>아래 주소를 길게 눌러 복사해요</h2><p class="note" style="margin-top:12px;-webkit-user-select:all;user-select:all;word-break:break-all">${esc(t)}</p><div class="btns"><button class="btn" data-do="close">닫기</button></div>`); } }
export function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }
const say = () => { const b = [...blocks()].sort((x, y) => P.mod(x.s - 240) - P.mod(y.s - 240)); return b.length ? b.map((x) => `${P.fmt(x.s)}, ${P.nameOf(x)}.`).join(' ') : '아직 비어 있어요. 할 일을 넣어 보세요.'; };
async function busy(el, fn) { if (el.disabled) return; el.disabled = true; try { await fn(); } finally { el.disabled = false; } }

// ── 누르면 할 일 ──
const D = {
  home: () => go('home'), go: (v) => { play('pop'); go(v); }, close, looks,
  sound: () => { S.sound = !S.sound; save(); dress(); play('ding'); toast(S.sound ? '효과음을 켰어요.' : '효과음을 껐어요.'); },
  voice: () => { S.voice = !S.voice; save(); dress(); if (S.voice) speak('이제 시간이 되면 읽어 줄게요.'); else speechSynthesis?.cancel(); toast(S.voice ? '읽어 주기를 켰어요.' : '읽어 주기를 껐어요.'); },
  dark: () => { S.dark = !S.dark; restyle(); },
  season: (v) => { S.season = v; undo = []; dayKey = 'week'; save(); play('pop'); const p = plan(); go(p ? (running(p) ? 'today' : 'make') : 'start'); },
  step: (v) => { V.step = +v; render(); },
  tpl: (v) => { S.plans[S.season] = newPlan(S.season, V.step || 30, v); save(); play('pop'); go('make'); },
  day: (v) => { dayKey = v; render(); },
  same: () => { const p = plan(); p.same = !p.same; if (!p.same && !p.end.length) p.end = p.week.map((b) => ({ ...b, id: P.uid() })); dayKey = p.same ? 'week' : 'end'; changed(); render(); toast(p.same ? '평일과 주말이 같아졌어요.' : '이제 주말 시계예요. 평일과 다르게 고쳐 보세요.'); },
  add: (v) => (v === 'custom' ? askName('내가 정하는 일', '', '✨', (n, e) => add('custom', n, e)) : add(v)),
  sel: (v) => dial.pick(v), unsel: () => dial.pick(null),
  del: () => { const id = dial.sel; dial.sel = null; play('off'); edit(blocks().filter((b) => b.id !== id)); },
  rename: () => { const b = blocks().find((x) => x.id === dial.sel); askName('이름 바꾸기', P.nameOf(b), P.emojiOf(b), (n, e) => { const c = { ...b }; delete c.name; delete c.emoji; if (n !== ACT[b.act].name) c.name = n; if (e !== ACT[b.act].emoji) c.emoji = e; edit(blocks().map((x) => (x.id === b.id ? c : x))); }); },
  nudge: (v) => {
    const b = blocks().find((x) => x.id === dial.sel), st = plan().step, d = v[1] === '+' ? st : -st, k = v[0];
    // 눈금에 맞지 않던 시간은 가까운 눈금으로 간다
    const t = P.mod(d > 0 ? Math.floor(b[k] / st) * st + st : Math.ceil(b[k] / st) * st - st), n = P.mod((k === 'e' ? t : b.e) - (k === 's' ? t : b.s)), L = P.len(b);
    if (!n || (d > 0) === (k === 's') && n > L || (d > 0) === (k === 'e') && n < L) return toast('여기까지만 바꿀 수 있어요.');
    play('tick'); edit(P.put(blocks(), { ...b, [k]: t }));
  },
  undo: () => { const u = undo.pop(); if (!u) return toast('되돌릴 것이 없어요.'); const [s, k, same, b] = u; if (s !== S.season || same !== plan().same) { undo = []; return toast('되돌릴 것이 없어요.'); } dayKey = k; setBlocks(b); changed(); play('off'); render(); },
  clear: () => { if (blocks().length) ask('시계를 모두 지울까요?', '색칠한 조각이 모두 사라져요. 되돌리기로 살릴 수 있어요.', '모두 지우기', () => { dial.sel = null; edit([]); play('off'); }); },
  read: () => speak(say(), true),
  lead: (v) => { plan().lead = +v; changed(); render(); },
  al: (v, el) => { const p = plan(); for (const k of ['week', 'end']) p[k] = p[k].map((b) => (b.id === v ? { ...b, al: !b.al } : b)); el.setAttribute('aria-checked', el.getAttribute('aria-checked') !== 'true'); play('tick'); changed(); },
  on: (v, el) => busy(el, async () => {
    const p = plan();
    if (p.to < P.ymd(new Date())) return toast('방학 끝나는 날이 지났어요. 날짜를 고쳐 주세요.');
    if (!P.alarmList(p).length) return toast('알림 받을 일을 하나라도 켜 주세요.');
    toast('알림을 켜는 중이에요…', 15000);
    try { const n = await A.turnOn(p); for (const x of Object.values(S.plans)) x.push = false; p.push = true; p.dirty = false; save(); play('cheer'); confetti(); render(); toast(`알림 ${n}개를 맡았어요. 시험 알림도 받아 보세요.`); }
    catch (e) { render(); toast(e.message === 'denied' ? '알림을 허용해야 켤 수 있어요.' : '알림을 켜지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.', 5000); }
  }),
  off: (v, el) => busy(el, async () => { try { await A.turnOff(); plan().push = false; save(); render(); toast('알림을 껐어요.'); } catch { toast('알림을 끄지 못했어요. 인터넷을 확인해 주세요.'); } }),
  test: (v, el) => busy(el, async () => { try { await A.test(); toast('보냈어요. 화면 위쪽을 봐요!'); } catch (e) { toast(e.message === 'wait' ? '조금 뒤에 다시 눌러 주세요. 계속 안 되면 알림을 껐다가 켜요.' : '시험 알림을 보내지 못했어요. 알림을 껐다가 다시 켜 보세요.', 5000); } }),
  outside: () => { const u = link(); if (/KAKAOTALK/i.test(navigator.userAgent)) location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(u)}`; else if (/Android/i.test(navigator.userAgent)) location.href = `intent://${u.replace('https://', '').replace('#', '%23')}#Intent;scheme=https;package=com.android.chrome;end`; else copy(u, '주소를 복사했어요. 사파리에 붙여 넣어요.'); },
  copy: () => copy(link(), '계획표 주소를 복사했어요.'),
  ics: () => { if (!P.alarmList(plan()).length) return toast('알림 받을 일을 하나라도 켜 주세요.'); download(new Blob([P.toIcs(plan())], { type: 'text/calendar' }), `${SN[S.season]}_계획표.ics`); toast('달력 파일을 받았어요. 파일을 열어 달력에 추가해요.'); },
  done: (v) => {
    const day = P.ymd(new Date()), k = `${S.season}|${day}`, before = rate(day), ds = doneOf(day), y = scrollY;
    S.done[k] = ds.includes(v) ? ds.filter((x) => x !== v) : [...ds, v]; save(); render(); scrollTo(0, y);
    const r = rate(day); if (before < 0.8 && r >= 0.8) { play('cheer'); confetti(); toast('오늘 도장을 받았어요. 참 잘했어요!'); speak('오늘 도장을 받았어요. 참 잘했어요!'); } else play(ds.includes(v) ? 'off' : 'ding');
    $(`[data-do=done][data-v="${v}"]`)?.focus({ preventScroll: true });
  },
  print: (v, el) => busy(el, async () => { toast('인쇄할 종이를 준비하고 있어요…'); (await import('./poster.js')).printAll(await posters()); }),
  png: (v, el) => busy(el, async () => { const { blobOf } = await import('./poster.js'); for (const [i, c] of (await posters()).entries()) download(await blobOf(c), `${SN[S.season]}_생활계획표${i ? '_주말' : ''}.png`); toast('그림을 저장했어요.'); }),
  submit: (v, el) => busy(el, async () => {
    const p = plan(); S.code = cleanCode($('#code').value);
    if (!p.who.trim()) { $('[data-in=who]').focus(); return toast('별명이나 번호를 먼저 적어 주세요.'); }
    if (S.code.length < 6) { $('#code').focus(); return toast('반 코드 6글자를 적어 주세요.'); }
    if (!p.week.length) return toast('계획표가 비어 있어요. 먼저 만들어 주세요.');
    try { await submit(S.season, p); p.sent = true; save(); play('cheer'); render(); toast('선생님께 보냈어요!'); }
    catch (e) { toast(e.message === 'no class' ? '그런 반 코드가 없어요. 글자를 다시 확인해 주세요.' : '보내지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.', 4500); }
  }),
  unsend: (v, el) => busy(el, async () => { try { await rpc('tt_unsubmit', { p_season: S.season, p_key: S.key }); plan().sent = false; save(); render(); toast('선생님 화면에서 내 계획표를 뺐어요.'); } catch { toast('거두지 못했어요. 인터넷을 확인해 주세요.'); } }),
  paste: () => open(`<h2>받은 계획표 가져오기</h2><label class="field" style="margin-top:14px">복사한 계획표 주소를 붙여 넣어요<input type="text" id="url" autocomplete="off"></label><div class="btns"><button class="btn" data-do="close">그만두기</button><button class="btn main" data-do="ok">가져오기</button></div>`, { ok: () => { const t = $('#url').value; if (P.decodePlan((t.match(/#p=([\w-]+)/) || [, t.trim()])[1])) close(); receive(t); } }),
  teacher: () => go('teacher'),
};
document.addEventListener('click', (e) => {
  const el = e.target.closest?.('[data-do]'); if (!el) return;
  const f = (dlg.contains(el) && acts[el.dataset.do]) || V.extra?.[el.dataset.do] || D[el.dataset.do];
  f?.(el.dataset.v, el);
});
document.addEventListener('change', (e) => {
  const k = e.target.dataset?.in, p = plan(); if (!k || !p) return;
  const v = e.target.value;
  if (k === 'from' || k === 'to') {
    const n = { from: p.from, to: p.to, [k]: v };
    const bad = !P.isYmd(v) ? '날짜를 골라 주세요.' : n.from > n.to ? '끝나는 날이 시작하는 날보다 빨라요.' : P.addDays(n.from, 120) < n.to ? '방학은 넉 달까지만 정할 수 있어요.' : '';
    if (bad) { e.target.value = p[k]; return toast(bad); }
    p[k] = v; changed(); return;
  }
  p[k] = P.clip(v.trim(), k === 'who' ? 8 : 40); changed(); if (screen === 'send') { const c = $('#code')?.value; render(); if ($('#code') && c) $('#code').value = c; }
});
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// ── 화면이 켜져 있을 때의 똑딱: 앱 안에서도 알려 준다 ──
let last = nowMin();
setInterval(() => {
  const m = nowMin(); if (m === last) return; last = m;
  const p = plan();
  if (running(p)) {
    const b = P.blocksFor(p, new Date()).find((x) => x.al && P.mod(x.s - p.lead) === m);
    if (b && document.visibilityState === 'visible') { play('ding'); toast(`${P.emojiOf(b)} ${p.lead ? `${p.lead}분 뒤에 ` : ''}${P.sayOf(b)}`, 9000); speak(P.sayOf(b)); }
  }
  if (screen === 'today' && !dlg.open) { const y = scrollY; render(); scrollTo(0, y); }
}, 4000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && screen === 'today') render(); });

// ── 시작 ──
export function setExtra(x) { V.extra = x; }
if (A.isIos) $('#manifest').href = '/manifest-ios.webmanifest';
A.register();
navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data === 'today') { const on = Object.entries(S.plans).find(([, p]) => p.push); if (on) S.season = on[0]; go('today'); } });
function boot() {
  const h = location.hash.slice(1);
  let first = 'home';
  if (h.startsWith('c=')) { S.code = cleanCode(h.slice(2)); save(); setTimeout(() => toast('우리 반 코드를 받았어요. 계획표를 만들면 선생님께 보낼 수 있어요.', 5000), 300); }
  if (h === 'today') { const on = Object.entries(S.plans).find(([, p]) => p.push) || Object.entries(S.plans).find(([, p]) => running(p)); if (on) { S.season = on[0]; first = 'today'; } else if (plan()) first = 'today'; }
  if (h.startsWith('teacher')) { V.setup = h.slice(8); first = 'teacher'; }
  screen = first; history.replaceState({ v: first, season: S.season }, '', '/'); render();
  if (h.startsWith('p=') && !receive(`#${h}`, true) && plan()) go(plan().push ? 'today' : 'alarm', false);
}
export const setupCode = () => V.setup;
addEventListener('hashchange', () => { if (location.hash.length > 1) boot(); });
if (Object.values(S.plans).some((p) => p.dirty)) sync(false);
boot();
