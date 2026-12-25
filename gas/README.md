# Apps Script 서버 코드 (암호화)

- `code.enc` : 서버 코드(Code.gs)를 암호화한 것. 열쇠 없이는 읽거나 바꿔 넣을 수 없음 (서명 확인)
- `code.ver` : 버전 표시. Apps Script 로더가 1분마다 이것만 확인하고, 바뀌면 `code.enc`를 받아 실행
- `build.js` : `node build.js Code.gs <출력 폴더> <열쇠 파일>` 로 위 두 파일을 만듦

열쇠는 Apps Script 스크립트 속성 `CODE_KEY`에만 있고 이 저장소에는 없음.
- `app.enc` : 화면 코드 원본 백업(암호화). `node backup.js dec app.enc out.tar.xz key.hex` 로 풂
- `history.enc` : 2026-12-25 이전 전체 이력 백업(암호화). `node backup.js dec history.enc out.tar key.hex` → git bundle 3개
