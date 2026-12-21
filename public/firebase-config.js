// Firebase 콘솔 > 프로젝트 설정 > 내 앱(웹)에서 복사한 값을 붙여 넣으세요.
// databaseURL 이 비어 있으면 화면은 자동으로 "데모 모드"(가상 데이터)로 동작합니다.
window.FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  databaseURL: "",   // 예: "https://내프로젝트-default-rtdb.asia-southeast1.firebasedatabase.app"
  projectId: "",
  appId: "",
};

// 아두이노가 데이터를 쓰는 Realtime Database 경로
window.DB_PATH = "energy/rooms";

// 이 시간(초) 이상 새 데이터가 없으면 '센서 끊김'으로 표시
window.STALE_SEC = 300;
