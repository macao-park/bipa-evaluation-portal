# BIPA 평가위원 자료실

웹페이지: https://macao-park.github.io/bipa-evaluation-portal/

관리자 `8 / 8`로 로그인하면 **평가준비** 탭에서 평가명·일자·시간·장소·평가위원 정보·기업명을 입력할 수 있습니다. 평가위원 계정은 `1 / 1`~`7 / 7`입니다.

**현재 연결 상태:** Apps Script 웹앱 주소를 연결했고 HTTP 응답과 자료실 HTML 제공을 확인했습니다. 실제 Google Drive 저장·다른 브라우저 동기화는 브라우저 연결 장애로 아직 실환경 검증하지 못했습니다.

Google 연결 자료실: https://script.google.com/macros/s/AKfycbxabQr3edknEf2GMHgpeYM-7uhDb7jcLlql0X1OfBd0osg8KTKIL8SrPad_tEdDgqFRzg/exec

[Google Apps Script 배포 안내](apps-script/README.md)에 따라 `apps-script/Code.gs`를 한 번 배포하면 Google Drive의 비공개 JSON에 저장하고 모든 노트북에서 동기화합니다. 생성된 웹앱 `/exec` 주소로 접속해야 합니다.

서류 작성·PDF 다운로드·관리자 자료 링크 기능을 유지합니다. PC 간 중복 로그인 차단과 강제 로그아웃은 이번 변경 범위에 포함하지 않았습니다.

검증: `npm install` 후 `npm test`. Google 서비스의 실제 배포·권한·브라우저 간 동작은 배포 후 별도 확인이 필요합니다.
