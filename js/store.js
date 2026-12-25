// 이 기기 안에 저장 + 에듀랩(Supabase)과 주고받기
import { SUPA_URL, SUPA_KEY } from './config.js';
import { fromTemplate, defaultDates } from './plan.js';
const KEY = 'ttokttak.v1';
const fresh = () => ({ v: 1, season: '', dark: matchMedia('(prefers-color-scheme: dark)').matches, pal: '', font: 'nsround', sound: true, voice: false, key: crypto.randomUUID?.() || [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, '0')).join(''), code: '', plans: {}, done: {}, got: '' });
export let S = fresh();
try { const old = JSON.parse(localStorage.getItem(KEY)); if (old?.v === 1) S = { ...S, ...old }; } catch { /* 처음 */ }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } };
export const newPlan = (season, step, tpl) => ({ step, ...defaultDates(season), lead: 0, week: fromTemplate(season, tpl), end: [], same: true, who: '', vow: '', push: false, sent: false });

export async function rpc(name, body) {
  const r = await fetch(`${SUPA_URL}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: SUPA_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
  const t = await r.text();
  if (!r.ok) throw new Error((() => { try { return JSON.parse(t).message; } catch { return 'server'; } })());
  return t ? JSON.parse(t) : null;
}
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
