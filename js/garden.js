// 반 캐릭터(화분 식물) 키우기
// - 경험치 = 지난 회차까지 쌓인 점수(classes.xpBase) + 진행 중인 회차 점수
// - 회차를 '종료'하면 그 회차 점수가 xpBase에 더해져 다음 회차로 이어짐

// 단계별 필요 경험치: 학교 상황에 맞게 숫자를 고쳐 쓰세요. (하루 만점 5점 기준, 5일 회차 만점 25점)
export const STAGES = [
  { name: '씨앗',       min: 0 },
  { name: '새싹',       min: 10 },
  { name: '떡잎 줄기',  min: 25 },
  { name: '어린 나무',  min: 45 },
  { name: '큰 나무',    min: 70 },
  { name: '꽃 핀 나무', min: 100 },
  { name: '열매 나무',  min: 140 },
];

export function stageOf(xp) {
  let idx = 0;
  STAGES.forEach((s, i) => { if (xp >= s.min) idx = i; });
  const cur = STAGES[idx], next = STAGES[idx + 1];
  return {
    idx, lv: idx + 1, name: cur.name, min: cur.min,
    next: next ? next.min : null, nextName: next ? next.name : null,
    pct: next ? Math.min(100, (xp - cur.min) / (next.min - cur.min) * 100) : 100,
  };
}

// R = computeRanking 결과
export function growthMap(R, round) {
  const live = round && !round.xpApplied;
  const map = new Map();
  for (const r of R.rows) {
    const base = Number(r.cls.xpBase || 0);
    const xp = base + (live ? r.total : 0);
    const last = R.lastDay ? r.perDay[r.perDay.length - 1].score : null;
    const prevXp = xp - (live && last !== null ? last : 0);
    const st = stageOf(xp);
    map.set(r.cls.id, {
      xp, st,
      mood: last === null ? 'calm' : last === R.fp ? 'happy' : 'sad',
      levelUp: last !== null && stageOf(prevXp).idx < st.idx,
    });
  }
  return map;
}

/* ---------- 그림 ---------- */
const LEAF = '#5cc46d', LEAF2 = '#3fa956', HI = '#8fe09b', TRUNK = '#8a5a35';

function face(mood) {
  const eyes = mood === 'sad'
    ? '<path d="M45 100 l7 -3 M75 100 l-7 -3" stroke="#3b2a20" stroke-width="2" stroke-linecap="round"/><circle cx="50" cy="105" r="2.4" fill="#3b2a20"/><circle cx="70" cy="105" r="2.4" fill="#3b2a20"/>'
    : mood === 'happy'
      ? '<path d="M46 105 q4 -5 8 0 M66 105 q4 -5 8 0" stroke="#3b2a20" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
      : '<circle cx="50" cy="104" r="2.6" fill="#3b2a20"/><circle cx="70" cy="104" r="2.6" fill="#3b2a20"/>';
  const mouth = mood === 'sad'
    ? '<path d="M54 115 q6 -5 12 0" stroke="#3b2a20" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M84 92 q3 5 0 7 q-3 -2 0 -7z" fill="#7cc7f2"/>'
    : mood === 'happy'
      ? '<path d="M53 110 q7 8 14 0z" fill="#3b2a20"/>'
      : '<path d="M54 111 q6 5 12 0" stroke="#3b2a20" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
  const blush = mood === 'sad' ? '' : '<circle cx="43" cy="110" r="3.5" fill="#f49a9a" opacity=".7"/><circle cx="77" cy="110" r="3.5" fill="#f49a9a" opacity=".7"/>';
  return eyes + mouth + blush;
}

const leafPair = (y, s) => `<path d="M60 ${y} q${-12 * s} ${-10 * s} ${-18 * s} ${-4 * s} q${8 * s} ${8 * s} ${18 * s} ${4 * s}z" fill="${LEAF}"/><path d="M60 ${y} q${12 * s} ${-10 * s} ${18 * s} ${-4 * s} q${-8 * s} ${8 * s} ${-18 * s} ${4 * s}z" fill="${LEAF}"/>`;
const canopy = () => `<rect x="55" y="48" width="10" height="36" rx="3" fill="${TRUNK}"/><path d="M60 66 l-10 -8 M60 60 l9 -8" stroke="${TRUNK}" stroke-width="4" stroke-linecap="round"/><circle cx="42" cy="44" r="17" fill="${LEAF2}"/><circle cx="78" cy="44" r="17" fill="${LEAF2}"/><circle cx="60" cy="32" r="22" fill="${LEAF2}"/><circle cx="52" cy="26" r="7" fill="${HI}" opacity=".55"/>`;
const flowers = pts => pts.map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="3.2" cx="-3" fill="#ff9cc0"/><circle r="3.2" cx="3" fill="#ff9cc0"/><circle r="3.2" cy="-3" fill="#ff9cc0"/><circle r="3.2" cy="3" fill="#ff9cc0"/><circle r="2" fill="#ffd54a"/></g>`).join('');
const fruits = pts => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#ef5350"/><circle cx="${x - 1.5}" cy="${y - 1.5}" r="1.3" fill="#fff" opacity=".7"/>`).join('');
const sparkle = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5z" fill="#ffd54a"/>`;

const PLANTS = [
  () => `<ellipse cx="60" cy="80" rx="7" ry="4.5" fill="#a0703f"/><path d="M60 76 q2 -5 5 -5" stroke="${LEAF}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  () => `<path d="M60 82 V62" stroke="#3f9a4f" stroke-width="3" stroke-linecap="round"/>${leafPair(64, 1)}`,
  () => `<path d="M60 82 V44" stroke="#3f9a4f" stroke-width="3.4" stroke-linecap="round"/>${leafPair(70, .8)}${leafPair(56, 1)}${leafPair(46, .7)}`,
  () => `<rect x="56" y="58" width="8" height="26" rx="3" fill="${TRUNK}"/><circle cx="60" cy="46" r="20" fill="${LEAF}"/><circle cx="53" cy="40" r="6" fill="${HI}" opacity=".6"/>`,
  () => canopy(),
  () => canopy() + flowers([[44, 40], [62, 22], [76, 46], [56, 46], [84, 34]]),
  () => canopy() + fruits([[44, 42], [64, 24], [78, 48], [55, 47], [84, 34], [38, 52]]) + sparkle(22, 20, 1.1) + sparkle(100, 14) + sparkle(104, 60, .8),
];

// size: 픽셀 크기, mood: happy | sad | calm, ghost: 아직 못 얻은 단계(회색)
export function plantSVG(idx, mood = 'calm', size = 64, ghost = false) {
  const pot = `<path d="M30 88 H90 L83 124 H37z" fill="#dd8a62"/><rect x="26" y="80" width="68" height="12" rx="4" fill="#c9714a"/><ellipse cx="60" cy="81" rx="30" ry="4" fill="#6b4a35"/>`;
  const style = ghost ? 'filter:grayscale(1);opacity:.28' : '';
  return `<svg class="plant" viewBox="0 0 120 128" width="${size}" height="${size * 128 / 120}" style="${style}" aria-hidden="true">${PLANTS[idx]()}${pot}${ghost ? '' : face(mood)}</svg>`;
}

export function xpBar(g, withText = true) {
  const { st, xp } = g;
  return `<div class="xp"><div class="bar"><i style="width:${st.pct.toFixed(1)}%"></i></div>${withText ? `<span class="muted small">${st.next !== null ? `${xp} / ${st.next} XP · ${st.nextName}까지 ${st.next - xp}점` : `${xp} XP · 최고 단계 달성!`}</span>` : ''}</div>`;
}
