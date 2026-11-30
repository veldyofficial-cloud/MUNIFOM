# MUNIFOM

어피니티 유니버스 1:1 맞춤 창작 상담 문의폼입니다.

공개 주소: https://veldyofficial-cloud.github.io/MUNIFOM/

## 현재 상태

- 6개 문항과 반응형 화면, 필수 입력 검증 구현
- 알림톡/문자 안내 문안은 [messages.md](messages.md)에 보관
- 제출 시 별도 서버가 monday.com `🌐 AF DISTANCE FRIENDS` 보드의 `문의폼` 항목 아래에 하위 항목을 만듭니다.
- 접수 서버의 `MONDAY_API_TOKEN`은 서버 전용 비밀 변수로 보관합니다. 토큰은 GitHub 소스나 브라우저 파일에 넣지 않습니다.
- 알림톡·문자 자동 발송은 발송 서비스가 연결될 때까지 대기 중이며, 현재는 제출 완료 화면을 표시합니다.
- 접수 서버: https://munifom-inquiry-api.veldy-1025.chatgpt.site

## 로컬 미리보기

`python -m http.server 8765` 실행 후 `http://localhost:8765`에 접속합니다.

학부모와 자녀의 연락처 및 정보를 다루므로, 배포 환경에서 `MONDAY_API_TOKEN`을 서버 전용 비밀 변수로 설정해야 합니다.
