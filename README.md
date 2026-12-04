# BIPA 평가위원 자료실

웹페이지: https://macao-park.github.io/bipa-evaluation-portal/

관리자 `8 / 8`로 로그인하면 **평가준비** 탭에서 평가명·일자·시간·장소·평가위원 정보·기업명을 입력할 수 있습니다. 평가위원 계정은 `1 / 1`~`7 / 7`입니다.

**현재 연결 상태:** Apps Script 웹앱 주소를 연결했고 HTTP 응답과 자료실 HTML 제공을 확인했습니다. 실제 Google Drive 저장·다른 브라우저 동기화는 브라우저 연결 장애로 아직 실환경 검증하지 못했습니다.

Google 연결 자료실: https://script.google.com/macros/s/AKfycbxabQr3edknEf2GMHgpeYM-7uhDb7jcLlql0X1OfBd0osg8KTKIL8SrPad_tEdDgqFRzg/exec

[Google Apps Script 배포 안내](apps-script/README.md)에 따라 `apps-script/Code.gs`를 한 번 배포하면 Google Drive의 비공개 JSON에 저장하고 모든 노트북에서 동기화합니다. 생성된 웹앱 `/exec` 주소로 접속해야 합니다.

서류 작성·PDF 다운로드·관리자 자료 링크 기능을 유지합니다. PC 간 중복 로그인 차단과 강제 로그아웃은 이번 변경 범위에 포함하지 않았습니다.

검증: `npm install` 후 `npm test`. Google 서비스의 실제 배포·권한·브라우저 간 동작은 배포 후 별도 확인이 필요합니다.

## 윤리감사실 명단 PDF 자동 입력

관리자 평가준비 → **명단 PDF 선택** → 노란 셀 인원의 성명·소속·직위와 자리 배정 확인 → **확인한 명단 적용** → **저장 및 동기화**.

- 섭외 완료 기준은 **노란색 셀**입니다. 참석 문구만으로 선택하지 않습니다.
- PDF 원본은 브라우저에서만 분석합니다. 전화번호·이메일·증빙자료는 저장하거나 전송하지 않습니다. 확인한 성명·소속·직위만 기존 저장 기능으로 Drive에 저장합니다.
- 미배정 자리는 기존 값을 유지하며 같은 자리에 두 명을 배정할 수 없습니다.
- 윤리감사실 표 형식의 텍스트 PDF(20MB·40쪽 이하)를 지원합니다. 이미지 스캔 명단은 OCR 처리된 사본이 필요합니다. 이미지 증빙 페이지는 건너뜁니다.
- 첨부 사례의 15개 명단 행 중 노란색 5명을 검증했습니다. 개인정보가 포함된 원본 파일은 저장소에 포함하지 않았습니다.
- PDF.js 4.10.38을 자체 제공하며 라이선스는 `docs/vendor/pdfjs-LICENSE.txt`에 있습니다.

Apps Script 서버 코드 변경은 없으므로 재배포할 필요 없이 웹앱을 새로고침하면 됩니다.
