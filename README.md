# 에너지 낭비 지도 (Firebase + HTML)

아두이노가 Firebase Realtime Database 에 올린 측정값을 읽어서,
학교 배치도 위에 실별 에너지 낭비 정도를 색으로 실시간 표시하는 웹사이트입니다.

```
아두이노/ESP32 ──(HTTPS PUT)──▶ Firebase Realtime DB ──(실시간 구독)──▶ index.html (지도)
```

## 폴더 구성

| 파일 | 역할 |
|---|---|
| `public/index.html` | 지도 웹페이지 본체 |
| `public/rooms.js` | 실 ID·이름·지도 좌표 목록 (실 추가/수정은 여기서) |
| `public/firebase-config.js` | Firebase 접속 정보, 낭비 판정 기준값 |
| `public/map.jpg` | 학교 배치도 이미지 |
| `database.rules.json` | DB 보안 규칙 |
| `firebase.json` | Firebase Hosting 배포 설정 |
| `tools/send_test_data.py` | 아두이노 없이 테스트 데이터를 보내는 스크립트 |

## 1. 데이터 형식 (아두이노가 보내야 할 내용)

경로: `energy/rooms/{실ID}` — 실마다 **최신값 하나를 덮어쓰기(PUT)** 합니다.

```json
{
  "occupied": false,          // 재실 여부 (true=사람 있음)
  "temp": 27.4,               // 온도 (℃)
  "humidity": 63,             // 습도 (%)
  "normal": false,            // 아두이노가 판단한 결과 (true=정상, false=비정상)
  "reason": "온도 높음, 습도 높음",  // (선택) 비정상 사유 — 지도 목록·상세에 그대로 표시
  "ts": {".sv": "timestamp"}  // 서버 시간 자동 기록
}
```

- `실ID` 는 `rooms.js` 의 첫 번째 값과 같아야 합니다. 예) 1-1반 = `J401`, 컴퓨터실 = `D403`
- `normal` 대신 `"status": "정상"` / `"비정상"` 으로 보내도 인식합니다.
- 요청 예시 (curl):
  ```
  curl -X PUT -d '{"occupied":false,"temp":27.4,"humidity":63,"normal":false,"reason":"온도 높음","ts":{".sv":"timestamp"}}' \
    "https://<DB주소>/energy/rooms/J401.json?auth=<데이터베이스 비밀키>"
  ```

## 2. 지도 표시 방식

정상/비정상 판단은 **아두이노가** 하고, 웹페이지는 그 결과를 그대로 보여 줍니다.

| 표시 | 의미 |
|---|---|
| 초록 | `normal: true` |
| 빨강 (깜빡임) | `normal: false` |
| 빗금 | 5분 이상 새 데이터 없음 (센서 끊김) — `firebase-config.js` 의 `STALE_SEC` 로 조정 |
| 실 오른쪽 위 ● / ○ | 사람 있음 / 빈 교실 |

오른쪽 목록은 **비정상인 빈 교실 → 비정상(재실) → 센서 끊김 → 정상** 순서로 정렬됩니다.
빈 교실인데 비정상(냉난방이 과하게 켜져 있는 등)인 곳이 에너지 낭비 의심 1순위이기 때문입니다.

## 3. Firebase 설정 순서

1. [Firebase 콘솔](https://console.firebase.google.com)에서 프로젝트 생성 → **Realtime Database** 만들기
2. 프로젝트 설정 → 내 앱 → 웹 앱 추가 → 나오는 설정값을 `public/firebase-config.js` 에 붙여넣기 (`databaseURL` 필수)
3. 보안 규칙: `database.rules.json` 내용을 콘솔 Realtime Database → 규칙 탭에 붙여넣기
   - 누구나 **읽기**는 가능, **쓰기**는 막혀 있습니다.
   - 아두이노는 **데이터베이스 비밀키**로 씁니다: 프로젝트 설정 → 서비스 계정 → 데이터베이스 비밀번호. 요청 주소 끝에 `?auth=비밀키` 를 붙입니다. 비밀키는 웹페이지 코드에 절대 넣지 마세요.
   - 수업 중 잠깐 테스트만 할 때는 `".write": false` 를 `true` 로 바꿔도 되지만, 그러면 누구나 값을 바꿀 수 있으니 테스트 후 꼭 되돌리세요.
4. 배포 (Firebase Hosting):
   ```
   npm install -g firebase-tools
   firebase login
   firebase init        # 기존 firebase.json 사용, 프로젝트 선택
   firebase deploy
   ```
   배포 없이 확인만 하려면 `public` 폴더에서 `python -m http.server` 실행 후 `http://localhost:8000` 접속.

## 4. 확인 방법

- `firebase-config.js` 를 비워 두거나 주소 뒤에 `?demo` 를 붙이면 가상 데이터로 동작합니다.
- `tools/send_test_data.py` 로 실제 DB에 테스트 값을 넣어 보고 지도가 바뀌는지 확인하세요.

## 5. 실 추가·좌표 수정

1. 지도 위 [좌표 확인] 버튼 → 실의 왼쪽 위, 오른쪽 아래를 차례로 클릭
2. 화면 아래에 나온 `x, y, 너비, 높이` 를 `rooms.js` 에 한 줄로 추가
   ```js
   ["J403", "새 교실", "재덕관", 4, 770, 422, 30, 48],
   ```

## 참고

- 실 상세의 온도·습도 추이 그래프는 **그 화면을 연 뒤부터** 받은 값입니다. 하루·한 달 기록이 필요하면 아두이노가
  `energy/history/{실ID}` 에 기록을 추가(POST)하도록 하고, 그 기록을 보여 주는 화면을 따로 만들면 됩니다.
