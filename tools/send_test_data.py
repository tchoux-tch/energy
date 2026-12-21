"""
아두이노 대신 테스트 데이터를 Firebase 로 보내는 스크립트.
아두이노(ESP32 등)가 보내야 하는 요청과 똑같은 형식입니다.

사용법:
  pip install requests
  python send_test_data.py https://내프로젝트-default-rtdb.firebasedatabase.app  데이터베이스비밀키

  (규칙에서 쓰기를 열어 둔 경우 비밀키는 생략 가능)
"""
import random
import sys
import time

import requests

DB_URL = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else ""
SECRET = sys.argv[2] if len(sys.argv) > 2 else ""
PATH = "energy/rooms"
ROOMS = ["J401", "J402", "J404", "J405", "J302", "J206", "D403", "D301", "D502", "I301"]

if not DB_URL:
    sys.exit("데이터베이스 URL 을 첫 번째 인자로 주세요.")

auth = f"?auth={SECRET}" if SECRET else ""
while True:
    for room in ROOMS:
        occupied = random.random() < 0.6
        temp = round(random.uniform(16, 29), 1)
        humidity = round(random.uniform(25, 75))
        # ↓ 실제로는 이 판단을 아두이노가 합니다 (아래 기준은 예시)
        reasons = []
        if temp > 26: reasons.append("온도 높음")
        elif temp < 18: reasons.append("온도 낮음")
        if humidity > 60: reasons.append("습도 높음")
        elif humidity < 40: reasons.append("습도 낮음")
        body = {
            "occupied": occupied,            # 재실 여부 (PIR 등)
            "temp": temp,                    # 온도 ℃
            "humidity": humidity,            # 습도 %
            "normal": not reasons,           # 아두이노 판정: true=정상, false=비정상
            "reason": ", ".join(reasons),    # (선택) 비정상 사유
            "ts": {".sv": "timestamp"},      # Firebase 서버 시간으로 기록
        }
        r = requests.put(f"{DB_URL}/{PATH}/{room}.json{auth}", json=body, timeout=10)
        print(room, r.status_code, temp, "℃", humidity, "%", "정상" if not reasons else "비정상")
    time.sleep(10)
