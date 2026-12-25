// 선생님 화면: 해마다, 방학마다 모인 계획표를 한눈에
import * as P from './plan.js';
import { draw, esc } from './dial.js';
import { ACT } from './acts.js';
import { SITE } from './config.js';
import { rpc } from './store.js';
import { $, open, close, ask, toast, qrSvg, setExtra, setupCode } from './app.js';
import { S } from './store.js';
const KEY = 'ttokttak.teacher';
// 학년도: 3월에 새해가 시작한다 (1·2월 겨울방학은 지난해 학년도)
const schoolYear = (d = new Date()) => d.getFullYear() - (d.getMonth() < 2 ? 1 : 0);
let pw = sessionStorage.getItem(KEY) || '', year = Math.max(2026, schoolYear()), season = [3, 4, 5, 6, 7, 8].includes(new Date().getMonth()) ? 'summer' : 'winter', data = null, box, days = 'week';
const years = () => Array.from({ length: Math.max(2026, schoolYear()) + 2 - 2026 + 1 }, (_, i) => 2026 + i);
const link = (c) => `${location.hostname === 'localhost' ? SITE : `${location.origin}/`}#c=${c}`;
const list = () => data.plans.filter((x) => x.season === season).map((x) => ({ ...x, got: P.decodePlan(x.data) })).filter((x) => x.got).sort((a, b) => a.who.localeCompare(b.who, 'ko', { numeric: true }));
const blocksOf = (p) => (p.same || days === 'week' ? p.week : p.end);

export function show(el) { box = el; setExtra(DO); if (setupCode() && !data) return setup(); pw ? load() : login(); }
function setup() {
  box.innerHTML = `<h1>선생님 비밀번호 정하기</h1><p class="lead">아이들 계획표를 볼 때 쓸 비밀번호예요. 처음 한 번만 정합니다.</p><form class="box stack" style="max-width:460px"><label class="field">새 비밀번호 (8글자 이상)<input type="password" id="pw" minlength="8" required autocomplete="new-password"></label><label class="field">한 번 더<input type="password" id="pw2" required autocomplete="new-password"></label><p class="err" role="alert"></p><button class="btn main">비밀번호 정하기</button></form>`;
  $('form', box).onsubmit = async (e) => {
    e.preventDefault(); const a = $('#pw').value, err = $('.err', box);
    if (a !== $('#pw2').value) { err.textContent = '두 비밀번호가 달라요.'; return; }
    e.submitter.disabled = true;
    try { if (await rpc('tt_teacher_setup', { p_setup: setupCode(), p_pw: a })) { pw = a; sessionStorage.setItem(KEY, pw); toast('비밀번호를 정했어요.'); return load(); } err.textContent = '이미 비밀번호를 정했거나 준비 코드가 달라요.'; }
    catch { err.textContent = '연결하지 못했어요. 인터넷을 확인해 주세요.'; }
    e.submitter.disabled = false;
  };
}
function login(msg = '') {
  box.innerHTML = `<h1>선생님 화면</h1><p class="lead">우리 반 아이들이 보낸 계획표를 한눈에 봅니다.</p><form class="box stack" style="max-width:460px"><label class="field">비밀번호<input type="password" id="pw" required autocomplete="current-password"></label><p class="err" role="alert">${msg}</p><button class="btn main">들어가기</button></form>`;
  $('form', box).onsubmit = (e) => { e.preventDefault(); e.submitter.disabled = true; pw = $('#pw').value; load(); };
}
async function load() {
  try { data = await rpc('tt_teacher_list', { p_pw: pw, p_year: year }); } catch { return login('연결하지 못했어요. 인터넷을 확인해 주세요.'); }
  if (!data) { pw = ''; sessionStorage.removeItem(KEY); return login('비밀번호가 달라요.'); }
  sessionStorage.setItem(KEY, pw); view();
}
function view() {
  if (!document.contains(box) || !document.title.startsWith('선생님')) return;
  const ks = list(), anyEnd = ks.some((k) => !k.got.plan.same);
  box.innerHTML = `<div class="between" style="flex-wrap:wrap"><h1>우리 반 계획표</h1><div class="btns"><button class="btn" data-do="t-load">🔄 새로 고침</button><button class="btn" data-do="t-out">나가기</button></div></div>
    <div class="stack" style="margin-top:14px"><div class="pick" role="group" aria-label="학년도">${years().map((y) => `<button data-do="t-year" data-v="${y}" aria-pressed="${y === year}">${y}</button>`).join('')}</div>
    <p class="dim">3월부터 다음 해 2월까지를 한 해로 봐요. ${year + 1}년 1·2월 겨울방학은 ${year}에 모입니다.</p>
    <div class="btns"><div class="pick" role="group" aria-label="방학">${[['summer', '여름방학'], ['winter', '겨울방학']].map(([k, t]) => `<button data-do="t-season" data-v="${k}" aria-pressed="${k === season}">${t} ${data.plans.filter((x) => x.season === k).length}</button>`).join('')}</div>
      ${anyEnd ? `<div class="pick" role="group" aria-label="요일">${[['week', '평일'], ['end', '주말']].map(([k, t]) => `<button data-do="t-days" data-v="${k}" aria-pressed="${k === days}">${t}</button>`).join('')}</div>` : ''}</div>
    <div class="box between" style="flex-wrap:wrap"><div><p>${year} 반 코드</p><p class="code">${data.code}</p></div><div class="btns"><button class="btn" data-do="t-qr">QR 크게 보기</button><button class="btn" data-do="t-copy">아이들에게 보낼 주소 복사</button>${ks.length ? '<button class="btn main" data-do="t-print">🖨️ 모두 인쇄하기</button>' : ''}</div></div>
    ${ks.length ? `<div class="kids">${ks.map((k) => `<button class="kid" data-do="t-open" data-v="${k.id}"><svg class="dial" viewBox="70 70 860 860" aria-hidden="true">${draw({ blocks: blocksOf(k.got.plan), season, mini: true })}</svg><b>${esc(k.who)}</b>${k.got.plan.vow ? `<span class="dim">${esc(k.got.plan.vow)}</span>` : ''}</button>`).join('')}</div>` : '<div class="note">아직 보낸 아이가 없어요. 반 코드 주소를 나눠 주면, 아이들이 계획표를 만든 뒤 “인쇄·보내기”에서 보낼 수 있어요.</div>'}</div>`;
}
function detail(id) {
  const k = list().find((x) => x.id === id), p = k.got.plan, b = blocksOf(p);
  open(`<div class="between"><h2>${esc(k.who)}</h2><button class="btn" data-do="close">닫기</button></div>${p.vow ? `<p style="margin-top:6px">다짐: ${esc(p.vow)}</p>` : ''}
    <div class="work" style="margin-top:12px"><div><svg class="dial" viewBox="20 20 960 960" role="img" aria-label="계획표">${draw({ blocks: b, season })}</svg></div>
    <div class="stack"><ul class="rows">${b.map((x) => `<li class="row"><span class="chip" style="background:var(--c-${ACT[x.act].color})">${esc(P.emojiOf(x))}</span><span class="t">${esc(P.nameOf(x))}<small>${P.fmt(x.s)}부터 ${P.fmt(x.e)}까지</small></span></li>`).join('')}</ul></div></div>
    <h3 style="margin:16px 0 8px">살펴볼 점</h3><ul class="rows">${P.advice(b).map((a) => `<li class="row"><span class="chip">${a.emoji}</span><span class="t">${a.text}</span><span>${a.ok ? '👍' : '💡'}</span></li>`).join('')}</ul>
    <p class="dim" style="margin-top:12px">${new Date(k.at).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })}에 보냈어요.</p>
    <div class="btns"><button class="btn" data-do="kdel">지우기</button><button class="btn main" data-do="kprint">인쇄하기</button></div>`, {
    kprint: () => print([k]),
    kdel: () => ask(`${esc(k.who)} 계획표를 지울까요?`, '선생님 화면에서 사라지고 되돌릴 수 없어요. 아이 기기에 있는 것은 그대로예요.', '지우기', async () => { try { if (!(await rpc('tt_teacher_delete', { p_pw: pw, p_id: k.id }))) throw 0; data.plans = data.plans.filter((x) => x.id !== k.id); view(); toast('지웠어요.'); } catch { toast('지우지 못했어요. 새로 고침한 뒤 다시 해 주세요.'); } }),
  }, true);
}
async function print(ks) {
  toast(`${ks.length}명 것을 준비하고 있어요…`, 20000);
  const { poster, printAll } = await import('./poster.js'), out = [];
  for (const k of ks) { const p = k.got.plan, o = { season, plan: { ...p, who: k.who }, look: S }; out.push(await poster({ ...o, blocks: p.week, dayName: p.same ? '' : '평일' })); if (!p.same) out.push(await poster({ ...o, blocks: p.end, dayName: '주말' })); }
  toast('인쇄 창을 열었어요.'); await printAll(out);
}
const DO = {
  't-load': () => load(), 't-out': () => { pw = ''; data = null; sessionStorage.removeItem(KEY); login(); },
  't-year': (v) => { year = +v; load(); }, 't-season': (v) => { season = v; view(); }, 't-days': (v) => { days = v; view(); }, 't-open': detail,
  't-print': () => print(list()),
  't-copy': () => navigator.clipboard.writeText(link(data.code)).then(() => toast('주소를 복사했어요. 학급 알림장에 붙여 넣으세요.'), () => toast('복사하지 못했어요. QR을 보여 주세요.')),
  't-qr': () => open(`<div style="text-align:center"><h2>폰으로 비추면 우리 반으로 들어와요</h2><div style="margin:16px auto">${qrSvg(link(data.code)).replace('class="qr"', 'class="qr" style="width:min(420px,100%)"')}</div><p class="code">${data.code}</p></div><div class="btns"><button class="btn" data-do="close">닫기</button></div>`),
};
