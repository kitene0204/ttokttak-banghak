// 선생님의 '때깔'에서 가져온 글꼴 39종과 색 조합 34개
const N = (p, v = '0.1.0') => `https://cdn.jsdelivr.net/npm/@noonnu/${p}@${v}/index.css`;
const G = (q) => `https://fonts.googleapis.com/css2?family=${q}&display=swap`;
const F = (id, name, family, cat, url) => ({ id, name, family, cat, url });
export const TITLE_FONT = N('line-seed-kr-bd');
export const FONTS = [
  F('nsround', '나눔스퀘어라운드', 'NanumSquareRound', '둥근', N('nanum-square-round')),
  F('tmoney', '티머니 둥근바람', 'TmoneyRoundWindExtraBold', '둥근', N('tmoney-round-wind-extra-bold')),
  F('korail', '코레일 둥근고딕', 'KorailRoundGothicBold', '둥근', N('korail-round-gothic-bold')),
  F('hyemin', 'IM혜민체', 'IM_Hyemin-Bold', '둥근', N('im-hyemin-bold')),
  F('jua', '배민 주아체', 'BMJUA', '귀여운', N('bmjua')),
  F('hanna', '배민 한나체 Pro', 'BMHANNAPro', '귀여운', N('bmhanna-pro')),
  F('binggrae', '빙그레체', 'Binggrae', '귀여운', N('binggrae')),
  F('cookierun', '쿠키런체', 'CookieRun-Regular', '귀여운', N('cookie-run-regular')),
  F('ssurround', '카페24 써라운드', 'Cafe24Ssurround', '귀여운', N('cafe24-ssurround')),
  F('maple', '메이플스토리체', 'MaplestoryOTFBold', '귀여운', N('maplestory-otf-bold')),
  F('katuri', '엄마까투리체', 'Katuri', '귀여운', N('katuri')),
  F('santokki', 'HS산토끼체', 'HS-Regular', '귀여운', N('hs-regular')),
  F('kyobo', '교보 손글씨', 'KyoboHand', '손글씨', N('kyobo-hand')),
  F('flowersalt', '꽃소금체', 'FlowerSalt', '손글씨', N('flower-salt')),
  F('dovemayo', '둘기마요', 'Dovemayo-Medium', '손글씨', N('dovemayo-medium')),
  F('kotrahope', '코트라 희망체', 'KOTRAHOPE', '손글씨', N('kotrahope')),
  F('penscript', '나눔손글씨 펜', 'Nanum Pen Script', '손글씨', G('Nanum+Pen+Script')),
  F('pretendard', '프리텐다드', 'Pretendard', '고딕', 'https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard-dynamic-subset.css'),
  F('gmarket', 'G마켓 산스', 'GmarketSansMedium', '고딕', N('gmarket-sans-medium')),
  F('suit', '수트 SUIT', 'SUIT-Regular', '고딕', N('suit-regular')),
  F('lineseed', 'LINE Seed', 'LINESeedKR-Bd', '고딕', TITLE_FONT),
  F('scdream', '에스코어 드림', 'S-CoreDream-3Light', '고딕', N('s-core-dream-3-light')),
  F('nexon', '넥슨 Lv.1 고딕', 'NEXON Lv1 Gothic OTF', '고딕', N('nexon-lv1-gothic-otf')),
  F('spoqa', '스포카 한 산스 네오', 'SpoqaHanSansNeo-Regular', '고딕', N('spoqa-han-sans-neo-regular')),
  F('nsneo', '나눔스퀘어 네오', 'NanumSquareNeo-Variable', '고딕', N('nanum-square-neo-variable')),
  F('jalnan', '여기어때 잘난체', 'yg-jalnan', '제목용', N('yg-jalnan')),
  F('dohyeon', '배민 도현체', 'BMDOHYEON', '제목용', N('bmdohyeon')),
  F('blackhan', '검은고딕', 'Black Han Sans', '제목용', G('Black+Han+Sans')),
  F('aggro', '어그로체', 'SBAggroB', '제목용', N('sb-aggro-b')),
  F('isamanru', '이사만루', 'GongGothicMedium', '제목용', N('gong-gothic-medium')),
  F('ohsquare', '카페24 아네모네', 'Cafe24Ohsquare', '제목용', N('cafe24-ohsquare')),
  F('onepop', '원스토어 모바일POP', 'ONE-Mobile-POP', '제목용', N('one-mobile-pop')),
  F('maruburi', '마루 부리', 'MaruBuri-Regular', '명조', N('maru-buri-regular')),
  F('ridi', '리디바탕', 'RIDIBatang', '명조', N('ridi-batang')),
  F('chosun', '조선일보명조', 'Chosunilbo_myungjo', '명조', N('chosunilbo-myungjo')),
  F('nmyeongjo', '나눔명조', 'Nanum Myeongjo', '명조', G('Nanum+Myeongjo:wght@400;700;800')),
  F('dunggeunmo', '둥근모꼴', 'DungGeunMo', '픽셀', N('dung-geun-mo')),
  F('neodgm', 'Neo둥근모', 'NeoDunggeunmo', '픽셀', N('neo-dunggeunmo')),
  F('galmuri', '갈무리11', 'Galmuri11', '픽셀', N('galmuri11', '0.1.19')),
];
export const FCATS = ['둥근', '귀여운', '손글씨', '고딕', '제목용', '명조', '픽셀'];
export const PALS = [
  ['솜사탕', '파스텔', 'FFD6E0 FFEFCF C1E7E3 B8C0FF'], ['봄소풍', '파스텔', 'FBF8CC FDE4CF FFCFD2 CFBAF0'],
  ['민트라떼', '파스텔', 'E3FDFD CBF1F5 A6E3E9 71C9CE'], ['라벤더', '파스텔', 'F5EFFF E5D9F2 CDC1FF A294F9'],
  ['복숭아', '파스텔', 'FFF2EB FFE8CD FFD6BA FFB4A2'], ['노을', '따뜻한', 'FFCDB2 FFB4A2 E5989B 6D6875'],
  ['귤밭', '따뜻한', 'FFF3E2 FFC26F F49D1A 8E3200'], ['테라코타', '따뜻한', 'F4EDE4 E9C46A E76F51 264653'],
  ['가을숲', '따뜻한', 'FEFAE0 DDA15E BC6C25 283618'], ['시나몬', '따뜻한', 'FAF3E0 EABF9F B85C38 2D2424'],
  ['바다', '차가운', 'CAF0F8 90E0EF 0096C7 023E8A'], ['북극', '차가운', 'F1F6F9 9BA4B5 394867 212A3E'],
  ['새벽', '차가운', 'E0E7FF A5B4FC 6366F1 1E1B4B'], ['빙하', '차가운', 'EEF5FF B4D4FF 86B6F6 176B87'],
  ['팝콘', '비비드', 'FFBE0B FB5607 FF006E 8338EC'], ['놀이터', '비비드', '06D6A0 FFD166 EF476F 118AB2'],
  ['형광펜', '비비드', 'F9F871 FFC75F FF9671 845EC2'], ['크레파스', '비비드', 'FFFFFF FF595E FFCA3A 1982C4'],
  ['오래된 사진', '빈티지', 'EDE0D4 DDB892 B08968 7F5539'], ['다방', '빈티지', 'F6E7D8 F68989 C65D7B 874356'],
  ['필름', '빈티지', 'F8EDE3 BDD2B6 A2B29F 798777'], ['우편함', '빈티지', 'F2E8CF E9D8A6 BB3E03 005F73'],
  ['한밤', '다크', '222831 393E46 00ADB5 EEEEEE'], ['네온시티', '다크', '0F0E17 2E2A4F FF8906 F25F4C'],
  ['딥포레스트', '다크', '0B2B26 163832 235347 8EB69B'], ['우주', '다크', '0D1B2A 1B263B 415A77 E0E1DD'],
  ['새싹', '자연', 'F1F8E8 D8EFD3 95D2B3 55AD9B'], ['숲길', '자연', 'DAD7CD A3B18A 588157 3A5A40'],
  ['모래사장', '자연', 'F2E9E4 C9ADA7 9A8C98 4A4E69'], ['하늘정원', '자연', 'F7F9F2 C4E1C1 89C2D9 3D5A80'],
  ['칠판', '교실', 'F5F1E3 FFD166 3E7C59 2F3E46'], ['공책', '교실', 'FFFDF7 E8EEF7 4A6FA5 1F2937'],
  ['급식시간', '교실', 'FFF8E7 FFB703 FB8500 219EBC'], ['알림장', '교실', 'FEF9EF FFCB77 FE6D73 227C9D'],
].map(([name, cat, hex], i) => ({ id: `p${i}`, name, cat, colors: hex.split(' ').map((h) => `#${h}`) }));
export const PCATS = ['파스텔', '따뜻한', '차가운', '비비드', '빈티지', '다크', '자연', '교실'];

// ── 색 4개로 화면 색 한 벌 만들기 (글자가 잘 보이게 스스로 조정) ──
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hexOf = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const sat = (c) => { const m = Math.max(...c); return m ? (m - Math.min(...c)) / m : 0; };
const W = [255, 255, 255], K = [0, 0, 0];
/** 조건이 맞을 때까지 한쪽 색으로 조금씩 옮긴다 */
const until = (c, to, ok) => { for (let t = 0; t <= 1; t += 0.04) { const x = mix(c, to, t); if (ok(x)) return x; } return to; };
export const CRAYONS = ['sleep', 'study', 'meal', 'read', 'move', 'play', 'life', 'art', 'home', 'rest', 'trip', 'custom'];

export function themeOf(pal, dark) {
  const cs = pal.colors.map(rgb), s = [...cs].sort((a, b) => lum(b) - lum(a));
  const light = s[0], deep = s[s.length - 1];
  const mid = s.slice(1, -1).sort((a, b) => sat(b) - sat(a));
  const bg = dark ? until(deep, K, (c) => lum(c) < 0.03) : until(light, W, (c) => lum(c) > 0.78);
  const paper = mix(bg, W, dark ? 0.08 : 0.7);
  const soft = dark ? mix(bg, W, 0.13) : mix(bg, s[1], 0.25);
  const to = dark ? W : K, bases = [bg, paper, soft];
  const read = (n) => (c) => bases.every((b) => ratio(c, b) >= n);
  const ink = until(dark ? light : deep, to, read(8));
  const accent = until(mid[0], to, read(4.6));
  const sub = until(mid[1] || deep, to, read(4.6));
  const pen = until(deep, K, (c) => lum(c) < 0.025);
  const crayon = (c) => hexOf(until(c, W, (x) => ratio(x, pen) >= 4.6));
  const out = {
    '--color-bg': hexOf(bg), '--color-paper': hexOf(paper), '--color-soft': hexOf(soft), '--color-ink': hexOf(ink),
    '--color-accent': hexOf(accent), '--color-accent-ink': hexOf(ratio(W, accent) >= 4.5 ? W : K), '--color-sub': hexOf(sub),
    '--color-line': hexOf(mix(bg, ink, 0.2)), '--on-crayon': hexOf(pen),
  };
  CRAYONS.forEach((k, i) => {
    const a = cs[i % 4], b = cs[(i + 1) % 4];
    out[`--c-${k}`] = crayon(i < 4 ? a : i < 8 ? mix(a, b, 0.5) : mix(a, W, 0.45));
  });
  return out;
}
