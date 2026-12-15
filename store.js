// 데이터 저장소: Firebase Firestore 또는 데모 모드(localStorage)
import { firebaseConfig } from './config.js';

export const DEMO = !firebaseConfig || !firebaseConfig.apiKey;

export const DEFAULT_ITEMS = [
  { id: 'light',  name: '전등 소등',          points: 2 },
  { id: 'hvac',   name: '냉난방기 전원 차단', points: 2 },
  { id: 'device', name: '전자기기 전원 차단', points: 1 },
];

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- Firebase ---------- */
const CDN = 'https://www.gstatic.com/firebasejs/10.12.2';
let fbPromise = null;
function fb() {
  if (!fbPromise) {
    fbPromise = (async () => {
      const [a, f, au] = await Promise.all([
        import(`${CDN}/firebase-app.js`),
        import(`${CDN}/firebase-firestore.js`),
        import(`${CDN}/firebase-auth.js`),
      ]);
      const app = a.initializeApp(firebaseConfig);
      let db;
      try {
        // 와이파이가 끊겨도 입력이 휴대폰에 저장되었다가 연결되면 전송됨
        db = f.initializeFirestore(app, { localCache: f.persistentLocalCache() });
      } catch (e) {
        db = f.getFirestore(app);
      }
      const auth = au.getAuth(app);
      return { f, au, db, auth };
    })();
  }
  return fbPromise;
}

/* ---------- 데모 모드 ---------- */
const KEY = 'energy-challenge-demo-v1';
const pad = n => String(n).padStart(2, '0');
const fmt = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
let memory = null;

function dload() {
  if (memory) return memory;
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* 무시 */ }
  if (!s) { s = seed(); }
  memory = s;
  dsave();
  return s;
}
function dsave() {
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch (e) { /* 무시 */ }
}
export function resetDemo() {
  try { localStorage.removeItem(KEY); } catch (e) { /* 무시 */ }
  memory = null;
}

function seed() {
  const s = { settings: { main: { items: DEFAULT_ITEMS, boardMessage: '' } }, rounds: {}, classes: {}, checks: {}, appeals: {}, logs: {} };
  const t = new Date();
  const mon = new Date(t.getFullYear(), t.getMonth(), t.getDate() - ((t.getDay() + 6) % 7));
  const fri = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 4);
  s.rounds.r1 = { name: '1회차', start: fmt(mon), end: fmt(fri), status: '진행' };
  for (let g = 1; g <= 3; g++) for (let n = 1; n <= 5; n++) {
    s.classes[`c${g}${n}`] = { grade: g, num: n, floor: g + 1 };
  }
  const todayStr = fmt(t);
  const days = [];
  for (let i = 0; i < 5; i++) {
    const d = fmt(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i));
    if (d < todayStr) days.push(d);
  }
  if (!days.length) days.push(fmt(mon));
  let r = 11;
  const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  for (const d of days) for (const cid of Object.keys(s.classes)) {
    s.checks[`r1_${cid}_${d}`] = {
      roundId: 'r1', classId: cid, date: d,
      results: { light: rnd() > 0.15, hvac: rnd() > 0.2, device: rnd() > 0.3 },
      afterSchool: rnd() < 0.04, memo: '', by: 'demo', at: new Date().toISOString(),
    };
  }
  return s;
}

/* ---------- 공통 API ---------- */
export async function list(col) {
  if (DEMO) return Object.entries(dload()[col] || {}).map(([id, v]) => ({ id, ...v }));
  const { f, db } = await fb();
  const snap = await f.getDocs(f.collection(db, col));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function listChecks(roundId) {
  if (DEMO) return (await list('checks')).filter(c => c.roundId === roundId);
  const { f, db } = await fb();
  const snap = await f.getDocs(f.query(f.collection(db, 'checks'), f.where('roundId', '==', roundId)));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function get(col, id) {
  if (DEMO) { const v = (dload()[col] || {})[id]; return v ? { id, ...v } : null; }
  const { f, db } = await fb();
  const d = await f.getDoc(f.doc(db, col, id));
  return d.exists() ? { id: d.id, ...d.data() } : null;
}

export async function put(col, id, data) {
  const clean = { ...data };
  delete clean.id;
  if (DEMO) {
    const s = dload();
    s[col] = s[col] || {};
    s[col][id] = JSON.parse(JSON.stringify(clean));
    dsave();
    return;
  }
  const { f, db } = await fb();
  await f.setDoc(f.doc(db, col, id), clean);
}

export async function add(col, data) {
  const id = newId();
  await put(col, id, data);
  return id;
}

export async function remove(col, id) {
  if (DEMO) { const s = dload(); if (s[col]) delete s[col][id]; dsave(); return; }
  const { f, db } = await fb();
  await f.deleteDoc(f.doc(db, col, id));
}

export async function getSettings() {
  const s = await get('settings', 'main');
  return {
    boardMessage: '',
    ...(s || {}),
    items: s && Array.isArray(s.items) && s.items.length ? s.items : DEFAULT_ITEMS,
  };
}
export async function saveSettings(s) { await put('settings', 'main', s); }

/* ---------- 로그인 (관리자·점검단 공용) ---------- */
export async function currentUser() {
  if (DEMO) {
    try { return sessionStorage.getItem('demo-user') ? { email: '데모 사용자' } : null; } catch (e) { return null; }
  }
  const { auth } = await fb();
  if (auth.authStateReady) await auth.authStateReady();
  return auth.currentUser;
}

export async function login(email, password) {
  if (DEMO) {
    if (password !== '1234') throw new Error('데모 모드 비밀번호는 1234입니다.');
    try { sessionStorage.setItem('demo-user', '1'); } catch (e) { /* 무시 */ }
    return;
  }
  const { au, auth } = await fb();
  await au.signInWithEmailAndPassword(auth, email, password);
}

export async function logout() {
  if (DEMO) { try { sessionStorage.removeItem('demo-user'); } catch (e) { /* 무시 */ } return; }
  const { au, auth } = await fb();
  await au.signOut(auth);
}
