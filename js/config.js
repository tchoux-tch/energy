// ===== 학교에 맞게 고쳐 쓰는 설정 파일 =====

// 화면 상단에 표시되는 이름
export const SCHOOL_NAME = "논산대건고등학교";
export const CHALLENGE_NAME = "반별 에너지 절약 랭킹 챌린지";

// Firebase 설정
// - null로 두면 "데모 모드"로 동작합니다. (데이터가 지금 쓰는 브라우저에만 저장됨, 로그인 비밀번호 1234)
// - 실제 운영할 때는 Firebase 콘솔 > 프로젝트 설정 > 내 앱(웹)에서 복사한 값을 넣으세요.
export const firebaseConfig = {
  apiKey: "AIzaSyC0O1y65cljPwf61zQp3p_rE2Jgh5Ascx8",
  authDomain: "energy-66b3f.firebaseapp.com",
  projectId: "energy-66b3f",
  storageBucket: "energy-66b3f.firebasestorage.app",
  messagingSenderId: "832544641191",
  appId: "1:832544641191:web:3bbce1a938edc5e3430b82",
  measurementId: "G-QD7G31179B"
};
/* 예시
export const firebaseConfig = {
  apiKey: "AIza....",
  authDomain: "my-school-energy.firebaseapp.com",
  projectId: "my-school-energy",
  storageBucket: "my-school-energy.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
*/
