// 화면 공통 기능: 날짜, 점수 계산, 순위, 머리글, 로그인 화면
import { SCHOOL_NAME, CHALLENGE_NAME } from './config.js';
import * as store from './store.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pad = n => String(n).padStart(2, '0');
export const fmt = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => fmt(new Date());
export function parse(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
const WD = ['일', '월', '화', '수', '목', '금', '토'];
export const dayLabel = s => { const d = parse(s); return `${d.getMonth() + 1}/${d.getDate()}(${WD[d.getDay()]})`; };
export const shortDay = s => WD[parse(s).getDay()];
export const param = k => new URLSearchParams(location.search).get(k);

export function weekdays(start, end) {
  const out = [];
  if (!start || !end) return out;
  for (let d = parse(start); d <= parse(end); d.setDate(d.getDate() + 1)) {
    const w = d.getDay();
    if (w > 0 && w < 6) out.push(fmt(d));
  }
  return out;
}

export const classLabel = c => c ? `${c.grade}학년 ${c.num}반` : '(삭제된 학급)';
export const sortClasses = cs => [...cs].sort((a, b) => a.grade - b.grade || a.num - b.num);
export const fullPoints = items => items.reduce((s, i) => s + Number(i.points || 0), 0);
export const checkId = (roundId, classId, date) => `${roundId}_${classId}_${date}`;

// 하루 점수: 방과후 사용 교실이거나 점검 기록이 없으면 만점
export function dayScore(check, items) {
  if (!check || check.afterSchool) return fullPoints(items);
  return items.reduce((s, i) => s + (check.results && check.results[i.id] === true ? Number(i.points) : 0), 0);
}

export function activeRound(rounds) {
  const live = rounds.filter(r => r.status === '진행').sort((a, b) => b.start.localeCompare(a.start));
  if (live.length) return live[0];
  return [...rounds].sort((a, b) => b.start.localeCompare(a.start))[0] || null;
}

// 순위 계산
// - 점검이 한 번이라도 이루어진 날만 계산에 넣음
// - 그날 점검 기록이 없는 학급은 만점 처리
// - 동점이면 만점 받은 날이 많은 반이 앞, 그래도 같으면 공동 순위
export function computeRanking({ classes, checks, items, round }) {
  const roundDays = weekdays(round.start, round.end);
  const rc = checks.filter(c => c.roundId === round.id && roundDays.includes(c.date));
  const days = [...new Set(rc.map(c => c.date))].sort();
  const map = new Map(rc.map(c => [c.classId + '|' + c.date, c]));
  const fp = fullPoints(items);

  const build = ds => {
    const rows = classes.map(cls => {
      let total = 0, fullDays = 0;
      const perDay = ds.map(d => {
        const check = map.get(cls.id + '|' + d);
        const score = dayScore(check, items);
        total += score;
        if (score === fp) fullDays++;
        return { date: d, check, score };
      });
      return {
        cls, total, fullDays, perDay,
        badge: roundDays.length > 0 && ds.length === roundDays.length && fullDays === roundDays.length,
      };
    });
    rows.sort((a, b) => b.total - a.total || b.fullDays - a.fullDays || a.cls.grade - b.cls.grade || a.cls.num - b.cls.num);
    rows.forEach((r, i) => {
      const p = rows[i - 1];
      r.rank = p && p.total === r.total && p.fullDays === r.fullDays ? p.rank : i + 1;
    });
    return rows;
  };

  const rows = build(days);
  if (days.length > 1) {
    const prev = new Map(build(days.slice(0, -1)).map(r => [r.cls.id, r.rank]));
    rows.forEach(r => { r.change = prev.get(r.cls.id) - r.rank; });
  }
  return { rows, days, roundDays, fp, max: days.length * fp, lastDay: days[days.length - 1] || null };
}

function assemble({ settings, rounds, classes, checks }) {
  const s = store.normalizeSettings(settings);
  return { settings: s, items: s.items, rounds, round: activeRound(rounds), classes: sortClasses(classes), checks };
}

export async function loadAll() {
  const [settings, rounds, classes] = await Promise.all([store.get('settings', 'main'), store.list('rounds'), store.list('classes')]);
  const round = activeRound(rounds);
  const checks = round ? await store.listChecks(round.id) : [];
  return assemble({ settings, rounds, classes, checks });
}

// 대시보드·게시판용: 데이터가 바뀔 때마다 cb 호출
export function watchAll(cb, onErr) {
  if (store.DEMO) {
    const run = () => loadAll().then(cb, onErr);
    run();
    setInterval(run, 5000);
    window.addEventListener('storage', run);
    return;
  }
  store.watchRaw(activeRound, raw => cb(assemble(raw)), onErr).catch(onErr);
}

export function changeBadge(change) {
  if (change === undefined || change === 0) return '<span class="chg same">–</span>';
  return change > 0 ? `<span class="chg up">▲${change}</span>` : `<span class="chg down">▼${-change}</span>`;
}

export function medal(rank) {
  return rank === 1 ? 'gold' : rank === 2 ? 'silver' : rank === 3 ? 'bronze' : '';
}

const BOLT = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>';

export function mountHeader(active) {
  const links = [['index.html', '순위'], ['check.html', '점검 입력'], ['admin.html', '관리'], ['board.html', '게시판 화면']];
  const h = document.createElement('header');
  h.className = 'site-header';
  h.innerHTML = `<a class="brand" href="index.html">${BOLT}<span>${esc(SCHOOL_NAME)} <b>에너지 챌린지</b></span></a>
    <nav>${links.map(([u, t]) => `<a href="${u}" class="${active === u ? 'on' : ''}">${t}</a>`).join('')}</nav>`;
  document.body.prepend(h);
  if (store.DEMO) {
    const b = document.createElement('div');
    b.className = 'demo-bar';
    b.textContent = '데모 모드: 데이터가 이 브라우저에만 저장됩니다. 실제 운영 전에 js/config.js에 Firebase 설정을 넣어 주세요.';
    h.after(b);
  }
  document.title = `${CHALLENGE_NAME} | ${SCHOOL_NAME}`;
}

export async function requireLogin(container, onReady) {
  let user = null;
  try { user = await store.currentUser(); } catch (e) { container.innerHTML = errorBox(e); return; }
  if (user) return onReady(user);
  container.innerHTML = `
    <form class="card login" autocomplete="on">
      <h2>관리자·점검단 로그인</h2>
      <p class="muted">${store.DEMO ? '데모 모드입니다. 비밀번호 <b>1234</b>로 들어갈 수 있어요.' : '학교에서 받은 계정으로 로그인하세요.'}</p>
      <label>이메일<input name="email" type="email" ${store.DEMO ? '' : 'required'} autocomplete="username"></label>
      <label>비밀번호<input name="pw" type="password" required autocomplete="current-password"></label>
      <p class="error" hidden></p>
      <button class="btn primary big" type="submit">로그인</button>
    </form>`;
  const form = container.querySelector('form');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const err = form.querySelector('.error');
    err.hidden = true;
    try {
      await store.login(form.email.value.trim(), form.pw.value);
      onReady(await store.currentUser());
    } catch (ex) {
      err.textContent = store.DEMO ? ex.message : '로그인에 실패했습니다. 이메일과 비밀번호를 확인해 주세요.';
      err.hidden = false;
    }
  });
}

export function errorBox(e) {
  console.error(e);
  return `<div class="card error-card"><b>데이터를 불러오지 못했습니다.</b><p class="muted">인터넷 연결과 js/config.js 설정을 확인해 주세요.</p><code>${esc(e && e.message)}</code></div>`;
}

export function toast(msg) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.append(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 2200);
}

export function downloadCSV(name, rows) {
  const csv = '﻿' + rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
}

export { store, SCHOOL_NAME, CHALLENGE_NAME };
