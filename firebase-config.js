// Firebase 콘솔 > 프로젝트 설정 > 내 앱(웹)에서 복사한 값을 붙여 넣으세요.
// databaseURL 이 비어 있으면 화면은 자동으로 "데모 모드"(가상 데이터)로 동작합니다.
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyC0O1y65cljPwf61zQp3p_rE2Jgh5Ascx8",
  authDomain: "energy-66b3f.firebaseapp.com",
  databaseURL: "https://energy-66b3f-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "energy-66b3f",
  storageBucket: "energy-66b3f.firebasestorage.app",
  messagingSenderId: "832544641191",
  appId: "1:832544641191:web:3bbce1a938edc5e3430b82",
  measurementId: "G-QD7G31179B"
};

// 아두이노가 데이터를 쓰는 Realtime Database 경로
window.DB_PATH = "energy/rooms";

// 이 시간(초) 이상 새 데이터가 없으면 '센서 끊김'으로 표시
window.STALE_SEC = 1200;

// 운영 시간: 이 시간 밖에는 '운영 시간 외'(옅은 회색)로 표시하고 빗금 처리하지 않음
window.OPERATING_HOURS = { days: [1,2,3,4,5], start: "07:00", end: "23:00" };

// N열 신호 코드 설명 (코드표를 받으면 채우기)
window.SIGNAL_CODES = {
  // 0: "정상",
  // 1: "...",
};
