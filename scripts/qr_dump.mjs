// QR이 정말 읽히는지 볼 때: node scripts/qr_dump.mjs > qr.pgm
import { readFileSync } from "node:fs";
import * as P from '../js/plan.js';
const qrcode = (()=>{const m={exports:{}};new Function("module","exports","define",readFileSync(new URL("../vendor/qrcode.js",import.meta.url),"utf8"))(m,m.exports);return m.exports})();
const w = P.fromTemplate('winter', 'basic'), p = { step: 30, from: '2026-12-31', to: '2027-02-28', lead: 0, week: w, end: P.fromTemplate('winter', 'active'), same: false, who: '7번', vow: '날마다 책 스무 쪽 읽기' };
const u = 'https://ttokttak-banghak.vercel.app/#p=' + P.encodePlan('winter', p), q = qrcode(0, 'L'); q.addData(u); q.make();
const n = q.getModuleCount(), k = 8, W = (n + 8) * k; console.error(u.length, n, u);
console.log(`P2\n${W} ${W}\n255`); for (let y = 0; y < W; y++) console.log(Array.from({ length: W }, (_, x) => { const a = Math.floor(y / k) - 4, b = Math.floor(x / k) - 4; return a >= 0 && b >= 0 && a < n && b < n && q.isDark(a, b) ? 0 : 255; }).join(' '));
