// 폰 알림: 켜기, 끄기, 바뀐 시간표 다시 맡기기
import { PUSH_FN } from './config.js';
import { rpc } from './store.js';
import { alarmList } from './plan.js';
const ua = navigator.userAgent;
export const isIos = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const inApp = /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\//i.test(ua);
export function status() {
  if (inApp) return 'inapp';
  if (isIos && !installed()) return 'ios';
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return 'none';
  return Notification.permission === 'denied' ? 'denied' : 'ok';
}
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const register = () => ('serviceWorker' in navigator ? navigator.serviceWorker.register('/sw.js').catch(() => null) : null);
const current = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
async function push(sub, plan) {
  const j = sub.toJSON();
  return rpc('tt_save', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_from: plan.from, p_to: plan.to, p_alarms: alarmList(plan) });
}
export async function turnOn(plan) {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('denied');
  const reg = await navigator.serviceWorker.ready;
  const { publicKey } = await fetch(PUSH_FN, { signal: AbortSignal.timeout(15000) }).then((r) => { if (!r.ok) throw new Error('server'); return r.json(); });
  let sub = await reg.pushManager.getSubscription();
  const old = sub?.options?.applicationServerKey, want = bytes(publicKey);
  if (old && !(old.byteLength === want.length && new Uint8Array(old).every((v, i) => v === want[i]))) { await sub.unsubscribe(); sub = null; }
  sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want });
  return push(sub, plan);
}
/** 계획표를 고친 뒤 다시 맡긴다. 알림 허락이 사라졌으면 false */
export async function refresh(plan) {
  const sub = await current(); if (!sub || Notification.permission !== 'granted') return false;
  await push(sub, plan); return true;
}
export async function turnOff() {
  const sub = await current(); if (!sub) return;
  await rpc('tt_off', { p_endpoint: sub.endpoint }); await sub.unsubscribe();
}
export async function test() {
  const sub = await current(); if (!sub) throw new Error('off');
  const r = await fetch(PUSH_FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ test: sub.endpoint }) });
  if (!r.ok) throw new Error(r.status === 429 ? 'wait' : 'server');
}
