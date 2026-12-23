/**
 * Web_Result 시트 → Firebase Realtime Database 자동 복사
 *
 * 설치 (구글 시트에서):
 *   1) 확장 프로그램 → Apps Script → 이 코드를 Code.gs 에 붙여넣고 저장
 *   2) 왼쪽 ⚙️ 프로젝트 설정 → 스크립트 속성 → 아래 두 개 추가
 *        DB_URL     = https://...firebasedatabase.app   (끝에 / 없이)
 *        DB_SECRET  = 데이터베이스 비밀키
 *   3) 위쪽 함수 선택에서 installTrigger 를 고르고 ▶ 실행 → 권한 허용 (처음 한 번)
 *      → 이후 5분마다 syncToFirebase 가 자동 실행됩니다.
 *   4) 바로 확인하려면 syncToFirebase 를 ▶ 실행 → 아래 '실행 로그' 확인
 *
 * 시트 규칙:
 *   - Web_Result 시트 2행부터 교실 한 줄씩, A~Q 는 기존 그대로
 *   - R열에 실ID (지도 rooms.js 의 ID, 예: J401) 를 적습니다. R열이 비어 있으면 그 줄은 건너뜁니다.
 */

const SHEET_NAME = 'Web_Result';
const DB_PATH = 'energy/rooms';
const ID_COL = 18; // R열

function syncToFirebase() {
  const props = PropertiesService.getScriptProperties();
  const dbUrl = (props.getProperty('DB_URL') || '').replace(/\/+$/, '');
  const secret = props.getProperty('DB_SECRET');
  if (!dbUrl || !secret) throw new Error('스크립트 속성에 DB_URL, DB_SECRET 을 넣어 주세요.');

  const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error(`'${SHEET_NAME}' 시트를 찾을 수 없습니다.`);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) { console.log('데이터 줄이 없습니다.'); return; }

  const rows = sheet.getRange(2, 1, lastRow - 1, ID_COL).getValues();
  const out = {};
  rows.forEach((r, i) => {
    const id = String(r[ID_COL - 1] || '').trim();
    if (!id) { if (r.some(v => v !== '')) console.log(`${i + 2}행: R열 실ID 가 비어 있어 건너뜀`); return; }
    if (/[.#$\[\]\/]/.test(id)) { console.log(`${i + 2}행: 실ID '${id}' 에 쓸 수 없는 문자(. # $ [ ] /)가 있음`); return; }
    const normal = parseNormal(r[10]);
    if (normal === null) { console.log(`${i + 2}행(${id}): K열 판단 결과가 '정상'/'비정상' 이 아니라 건너뜀 → '${r[10]}'`); return; }
    out[id] = clean({
      updatedAt: toMillis(r[0]),           // A 분석 결과 갱신 시각
      ts: toMillis(r[1]) || toMillis(r[0]),// B 센서 측정 시각 (지도 '센서 끊김' 판정 기준)
      occupied: parseOccupied(r[2]),       // C 재실/부재
      heater: parseOnOff(r[3]),            // D 난방기 ON/OFF
      temp: toNum(r[4]),                   // E 현재 온도
      humidity: toNum(r[5]),               // F 현재 습도
      tempFilled: toNum(r[6]),             // G 결측치 복원 온도
      humFilled: toNum(r[7]),              // H 결측치 복원 습도
      predTemp: toNum(r[8]),               // I 30분 후 예측 온도
      predAt: toMillis(r[9]),              // J 예측 목표 시각
      normal: normal,                      // K 최종 판단
      device: toStr(r[11]),                // L 장치 및 센서 상태
      detail: toStr(r[12]),                // M 판단 상세 설명
      signal: toNum(r[13]),                // N 신호 코드
      bestK: toNum(r[14]),                 // O 최적 K값
      samples: toNum(r[15]),               // P 학습 사례 수
      model: toStr(r[16]),                 // Q 모델 버전
    });
  });

  const ids = Object.keys(out);
  if (!ids.length) { console.log('보낼 교실이 없습니다.'); return; }

  // 여러 교실을 한 번의 요청으로 갱신 (교실마다 통째로 덮어씀)
  const res = UrlFetchApp.fetch(`${dbUrl}/${DB_PATH}.json?auth=${encodeURIComponent(secret)}`, {
    method: 'patch',
    contentType: 'application/json',
    payload: JSON.stringify(out),
    muteHttpExceptions: true,
  });
  const code = res.getResponseCode();
  if (code !== 200) throw new Error(`Firebase 전송 실패 HTTP ${code}: ${res.getContentText().slice(0, 300)}`);
  console.log(`전송 완료: ${ids.join(', ')}`);
}

/** 5분마다 실행되도록 트리거 설치 (한 번만 실행) */
function installTrigger() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'syncToFirebase')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncToFirebase').timeBased().everyMinutes(5).create();
  console.log('트리거 설치 완료: 5분마다 syncToFirebase 실행');
}

// ───── 값 변환 도우미 ─────────────────────────────────
function parseNormal(v) {
  const s = String(v).trim();
  if (/비정상|abnormal|false/i.test(s)) return false;
  if (/정상|normal|true/i.test(s)) return true;
  return null;
}
function parseOccupied(v) {
  if (v === true || v === false) return v;
  const s = String(v).trim();
  if (/부재|없음|^false$|^0$/i.test(s)) return false;
  if (/재실|있음|^true$|^1$/i.test(s)) return true;
  return null;
}
function parseOnOff(v) {
  if (v === true || v === false) return v;
  const s = String(v).trim();
  if (/off|꺼짐|끔|^false$|^0$/i.test(s)) return false;
  if (/on|켜짐|켬|^true$|^1$/i.test(s)) return true;
  return null;
}
function toNum(v) {
  if (v === '' || v === null) return null;
  const n = Number(String(v).replace(/[^\d.\-]/g, ''));
  return isFinite(n) && String(v).trim() !== '' ? n : null;
}
function toStr(v) { const s = String(v == null ? '' : v).trim(); return s ? s.slice(0, 500) : null; }
function toMillis(v) {
  if (v instanceof Date) return v.getTime();
  const s = String(v || '').trim();
  if (!s) return null;
  // "2026-12-23 10:40" / "2026. 12. 23 10:40:00" 등을 한국 시간으로 해석
  const m = s.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})\D+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (m) {
    const p = x => String(x || 0).padStart(2, '0');
    let hh = Number(m[4]);
    if (/오후|pm/i.test(s) && hh < 12) hh += 12;
    if (/오전|am/i.test(s) && hh === 12) hh = 0;
    return Date.parse(`${m[1]}-${p(m[2])}-${p(m[3])}T${p(hh)}:${m[5]}:${p(m[6])}+09:00`);
  }
  const t = Date.parse(s);
  return isNaN(t) ? null : t;
}
function clean(o) { Object.keys(o).forEach(k => (o[k] === null || o[k] === undefined) && delete o[k]); return o; }
