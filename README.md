# BIPA 평가위원 자료실 — 무료 정적 웹페이지

웹페이지는 `docs/index.html`이며 GitHub Pages에서 제공합니다. Render·유료 서버·설치는 필요하지 않습니다.

**현재 상태:** GitHub Pages 게시 및 Supabase 공유 저장소 연결 완료. 실제 운영 로그인은 프로젝트 소유자가 계정 1~8의 비밀번호를 설정한 후 사용할 수 있습니다. 브라우저 localStorage만으로 중복 로그인을 차단하지 않습니다.

웹페이지: https://macao-park.github.io/bipa-evaluation-portal/

## 한 번만 필요한 무료 연결 설정

1. Supabase에서 Free 프로젝트를 만듭니다. 유료 요금제로 업그레이드하지 않습니다.
2. SQL Editor에서 `supabase/schema.sql` 전체를 실행합니다.
3. 같은 SQL Editor에서 아래 쿼리로 계정 1~8을 설정합니다. 모든 `숫자비밀번호`를 각 계정의 숫자 비밀번호로 바꾸고 실행합니다. 실제 비밀번호를 GitHub에 저장하지 마세요.

```sql
insert into bipa_private.accounts(id,password_hash)
select id, extensions.crypt(pw, extensions.gen_salt('bf'))
from (values
 ('1','숫자비밀번호'), ('2','숫자비밀번호'), ('3','숫자비밀번호'),
 ('4','숫자비밀번호'), ('5','숫자비밀번호'), ('6','숫자비밀번호'),
 ('7','숫자비밀번호'), ('8','숫자비밀번호')
) as credentials(id,pw)
on conflict(id) do update set password_hash=excluded.password_hash;
```

4. Supabase 프로젝트 URL과 **publishable 키 또는 기존 anon 키**를 `docs/config.js`에 넣습니다. `service_role` 키와 DB 비밀번호는 절대 넣지 않습니다. 공개 키는 테이블에 접근할 수 없고 지정된 자리 관리 함수만 호출할 수 있습니다.
5. GitHub 저장소 Settings → Pages → Deploy from a branch → `main` / `/docs` → Save. 생성된 Pages 주소를 공유합니다.

## 동작

- 평가위원 아이디 1~7, 관리자 아이디 8. 비밀번호는 위 설정값입니다.
- 로그인 성공 시 자리를 점유합니다. 자리 클릭만으로는 점유하지 않습니다.
- DB 트랜잭션 잠금과 고유 인덱스로 동시에 로그인해도 한 명만 성공합니다.
- 5초마다 자리 상태와 평가준비 변수를 동기화합니다.
- 관리자는 확인/취소 팝업을 거쳐 강제 로그아웃합니다. 평가위원은 다음 상태 확인 때 로그아웃됩니다.
- 정상 로그아웃하면 즉시 자리가 해제됩니다. 창 닫힘·연결 끊김은 마지막 상태 확인에서 3분 후 해제됩니다. 브라우저가 백그라운드 탭을 오래 정지하면 세션도 만료될 수 있습니다.
- 연결 실패 시 새 로그인과 서류 작업을 차단합니다.
- 로그인 토큰은 해당 브라우저 탭의 sessionStorage에 저장됩니다. 비밀번호와 주민번호·서명·평가점수는 공유 DB에 저장하지 않습니다. 점수는 새로고침 시 사라집니다.
- 무료 서비스 사용량 제한과 미사용 프로젝트 일시정지가 적용될 수 있으므로 평가 전에 접속을 확인합니다.

## 고화질 서류

HWP에서 글꼴을 포함한 PDF로 내보내는 방식이 가장 선명합니다. 현재 HTML에 포함된 저해상도 이미지는 확대해도 원본 품질이 높아지지 않습니다. 이미지로 교체하려면 A4 기준 300dpi(2480×3508px) PNG를 권장합니다.

## 개발 및 검증

`python test_static.py`는 로컬 Docker의 PostgreSQL에서 동시 자리 점유, 권한, 강제 로그아웃, 설정 충돌을 검증합니다. 실제 Supabase 연결과 GitHub Pages 운영 확인은 별도 필요합니다.

이전 Python 서버 파일은 비교·보관용입니다. 정적 배포에는 `docs/`만 사용하며, Render 유료 배포 설정은 제거했습니다.
