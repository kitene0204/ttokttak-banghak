// 똑딱방학 알림 보내기. 바깥 도구 없이 웹 푸시 규격(RFC 8291·8292)을 그대로 따른다.
// 올릴 때 Verify JWT 는 끈다. 누가 불러도 '시간이 된 알림'만 한 번 나가서 안전하다.
const env = (k: string) => (globalThis as any).Deno?.env.get(k) ?? '';
const te = new TextEncoder();
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, apikey, authorization', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

export const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const EC = { name: 'ECDH', namedCurve: 'P-256' };
const hkdf = async (salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number) =>
  new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info } as any, await crypto.subtle.importKey('raw', ikm as any, 'HKDF', false, ['deriveBits']), n * 8));

/** 폰만 열어 볼 수 있게 내용을 잠근다 */
export async function encrypt(text: string, p256dh: string, auth: string, fixed?: { salt: Uint8Array; keys: CryptoKeyPair }) {
  const ua = unb64u(p256dh);
  const keys = fixed?.keys ?? (await crypto.subtle.generateKey(EC, true, ['deriveBits'])) as CryptoKeyPair;
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, EC, false, []) }, keys.privateKey, 256));
  const ikm = await hkdf(unb64u(auth), shared, cat(te.encode('WebPush: info\0'), ua, as), 32);
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(te.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, as.length]), as, body);
}

const publicOf = (jwk: JsonWebKey) => b64u(cat(new Uint8Array([4]), unb64u(jwk.x!), unb64u(jwk.y!)));
/** 우리 앱이 보낸 알림이라는 서명 */
export async function vapid(jwk: JsonWebKey, endpoint: string) {
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const part = (o: unknown) => b64u(te.encode(JSON.stringify(o)));
  const head = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'https://ttokttak-banghak.vercel.app' })}`;
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(head)));
  return `vapid t=${head}.${b64u(sig)}, k=${publicOf(jwk)}`;
}

async function db(path: string, body?: unknown, prefer = '') {
  const secret = env('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}').default || '';
  const headers: Record<string, string> = { apikey: secret, 'Content-Type': 'application/json' };
  if (secret.startsWith('eyJ')) headers.Authorization = `Bearer ${secret}`;
  if (prefer) headers.Prefer = prefer;
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/${path}`, { method: body === undefined ? 'GET' : 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) throw new Error(`db ${path} ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

let cached: JsonWebKey | null = null;
/** 서명 열쇠는 처음 한 번 스스로 만들어 표에 넣어 둔다. 사람은 볼 일이 없다. */
async function signingKey(): Promise<JsonWebKey> {
  if (cached) return cached;
  const read = async () => (await db('tt_vapid?id=eq.1&select=jwk'))[0]?.jwk;
  let jwk = await read();
  if (!jwk) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    const { kty, crv, x, y, d } = await crypto.subtle.exportKey('jwk', k.privateKey);
    await db('tt_vapid', { id: 1, jwk: { kty, crv, x, y, d } }, 'resolution=ignore-duplicates');
    jwk = await read();
  }
  return (cached = jwk);
}

type Job = { endpoint: string; p256dh: string; auth: string; title: string; body: string };
async function send(j: Job, jwk: JsonWebKey) {
  const r = await fetch(j.endpoint, {
    method: 'POST',
    headers: { Authorization: await vapid(jwk, j.endpoint), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '900', Urgency: 'high' },
    body: await encrypt(JSON.stringify({ title: j.title, body: j.body }), j.p256dh, j.auth),
  });
  await r.body?.cancel();
  if (r.status === 404 || r.status === 410) await db('rpc/tt_off', { p_endpoint: j.endpoint }); // 알림을 끈 폰
  return r.ok;
}

export async function handle(req: Request) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const jwk = await signingKey();
    if (req.method === 'GET') return json({ publicKey: publicOf(jwk) });
    const input = await req.json().catch(() => ({}));
    let jobs: Job[];
    if (typeof input?.test === 'string') {
      jobs = (await db('rpc/tt_test', { p_endpoint: input.test })).map((s: Job) => ({ ...s, title: '⏰ 똑딱! 알림이 잘 와요', body: '계획한 시간이 되면 이렇게 알려 줄게요.' }));
      if (!jobs.length) return json({ error: 'wait' }, 429);
    } else jobs = await db('rpc/tt_claim', {});
    let sent = 0;
    for (let i = 0; i < jobs.length; i += 40) {
      const done = await Promise.allSettled(jobs.slice(i, i + 40).map((j) => send(j, jwk)));
      sent += done.filter((d) => d.status === 'fulfilled' && d.value).length;
    }
    return json({ due: jobs.length, sent }, input?.test && !sent ? 502 : 200);
  } catch (e) {
    console.error(e);
    return json({ error: 'server' }, 500);
  }
}
(globalThis as any).Deno?.serve(handle);
