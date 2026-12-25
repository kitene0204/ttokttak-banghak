// 할 일 목록. color는 css의 --c-이름, group은 살펴보기에서 더하는 묶음
const A = (id, emoji, name, say, color, group, dur = 60, season = '') => ({ id, emoji, name, say, color, group, dur, season });
export const ACTS = [
  A('swim', '🏊', '물놀이', '물놀이 할 시간이에요!', 'trip', 'move', 90, 'summer'),
  A('bug', '🦋', '곤충·식물 관찰', '곤충과 식물을 관찰할 시간이에요!', 'home', 'study', 60, 'summer'),
  A('melon', '🍉', '시원한 간식', '시원한 간식 먹을 시간이에요!', 'meal', 'life', 30, 'summer'),
  A('snow', '⛄', '눈놀이', '눈놀이 할 시간이에요!', 'trip', 'move', 60, 'winter'),
  A('sled', '🛷', '썰매·스케이트', '썰매와 스케이트 탈 시간이에요!', 'life', 'move', 90, 'winter'),
  A('tangerine', '🍊', '따뜻한 간식', '따뜻한 간식 먹을 시간이에요!', 'meal', 'life', 30, 'winter'),
  A('sleep', '😴', '잠자기', '잠잘 시간이에요. 잘 자요!', 'sleep', 'sleep', 540),
  A('wash', '🧼', '일어나서 씻기', '일어나서 씻을 시간이에요!', 'life', 'life', 30),
  A('meal', '🍚', '밥 먹기', '밥 먹을 시간이에요!', 'meal', 'life'),
  A('homework', '✏️', '방학 숙제', '방학 숙제 할 시간이에요!', 'study', 'study'),
  A('book', '📚', '책 읽기', '책 읽을 시간이에요!', 'read', 'study'),
  A('academy', '🎒', '학원 가기', '학원 갈 시간이에요!', 'study', 'study', 120),
  A('sport', '⚽', '운동하기', '운동할 시간이에요!', 'move', 'move'),
  A('friend', '🤝', '친구랑 놀기', '친구랑 놀 시간이에요!', 'move', 'free', 90),
  A('game', '🎮', '게임·영상', '게임이나 영상을 볼 시간이에요!', 'play', 'screen'),
  A('art', '🎨', '그리기·만들기', '그리고 만들 시간이에요!', 'art', 'free'),
  A('music', '🎹', '악기 연습', '악기 연습할 시간이에요!', 'art', 'study'),
  A('help', '🧹', '집안일 돕기', '집안일 도울 시간이에요!', 'home', 'life', 30),
  A('family', '🏠', '가족 시간', '가족과 함께할 시간이에요!', 'home', 'free'),
  A('rest', '🛋️', '쉬기', '푹 쉴 시간이에요!', 'rest', 'free'),
  A('diary', '📔', '일기 쓰기', '일기 쓸 시간이에요!', 'read', 'study', 30),
  A('custom', '✨', '내가 정하기', '', 'custom', 'free'),
];
export const ACT = Object.fromEntries(ACTS.map((a) => [a.id, a]));
export const EMOJIS = ['✨', '🐶', '🐱', '🚲', '🏀', '🎤', '🧩', '🍳', '🌱', '💻', '🎬', '⛪', '🏥', '🚗', '💪', '🎁'];

// 본보기 하루: [할 일, 시작 시, 끝 시]
export const TEMPLATES = {
  summer: [
    { id: 'basic', name: '골고루 하루', tip: '공부도 놀이도 알맞게. 더운 한낮에는 집 안에서 지내요.', rows: [['sleep', 22, 7], ['wash', 7, 8], ['meal', 8, 9], ['homework', 9, 10], ['book', 10, 11], ['art', 11, 12], ['meal', 12, 13], ['rest', 13, 14], ['academy', 14, 16], ['melon', 16, 17], ['sport', 17, 18], ['meal', 18, 19], ['family', 19, 20], ['game', 20, 21], ['diary', 21, 22]] },
    { id: 'active', name: '신나는 하루', tip: '아침에 할 일을 끝내고 오후에 실컷 놀아요.', rows: [['sleep', 21, 6], ['wash', 6, 7], ['meal', 7, 8], ['homework', 8, 10], ['bug', 10, 11], ['book', 11, 12], ['meal', 12, 13], ['rest', 13, 14], ['swim', 14, 16], ['melon', 16, 17], ['friend', 17, 18], ['meal', 18, 19], ['diary', 19, 20], ['family', 20, 21]] },
  ],
  winter: [
    { id: 'basic', name: '골고루 하루', tip: '공부도 놀이도 알맞게. 따뜻한 낮에 밖에 나가요.', rows: [['sleep', 22, 8], ['wash', 8, 9], ['meal', 9, 10], ['homework', 10, 11], ['book', 11, 12], ['meal', 12, 13], ['sport', 13, 14], ['tangerine', 14, 15], ['academy', 15, 17], ['art', 17, 18], ['meal', 18, 19], ['family', 19, 20], ['game', 20, 21], ['diary', 21, 22]] },
    { id: 'active', name: '신나는 하루', tip: '아침에 할 일을 끝내고 오후에 눈밭으로 나가요.', rows: [['sleep', 21, 7], ['wash', 7, 8], ['meal', 8, 9], ['homework', 9, 11], ['book', 11, 12], ['meal', 12, 13], ['snow', 13, 14], ['sled', 14, 16], ['tangerine', 16, 17], ['rest', 17, 18], ['meal', 18, 19], ['diary', 19, 20], ['family', 20, 21]] },
  ],
};
