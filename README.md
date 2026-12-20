# 우리 가족 홈

가족끼리 쓰는 공유 홈페이지예요. 이메일이나 비밀번호 없이, 처음 들어올 때 한 번만 "누구세요?"에서 이름을 고르면 그 휴대폰에서는 계속 그 사람으로 기억해요.

## 할 수 있는 것

- **사진·영상**: 구글 드라이브 공유 폴더 [우리 가족 사진·영상](https://drive.google.com/drive/folders/1N8ZX8dpiLtuph5BSt2AMHF8Ohs560cZv)에 모아요. 홈페이지 "사진·영상" 메뉴에 폴더가 그대로 보여요. 링크가 있는 사람은 누구나 보고 올릴 수 있어요(링크 있는 누구나 편집자). 휴대폰에 구글 계정이 로그인돼 있으면 따로 초대 없이 바로 올라가요. 폴더 ID는 `config.js`의 `DRIVE_FOLDER_ID`.
- **공지사항**: 첫 화면 맨 위. 고정 공지는 항상 위에
- **진료 기록**: 누가, 날짜, 병원·진료과, 진료 의사, 아픈 곳, 진료 내용, 진단, 처방, 다음 진료일, 처방전·진단서 사진(또는 PDF)
- **과거 병력표**: 가족마다 질병·수술·입원·검사·예방접종을 표로 정리
- **보험**: 건강보험공단이나 보험사, 상품명, 증권번호, 전화, 약관 PDF 첨부, "보험 청구하러 가기" 버튼 (청구 페이지 주소를 넣으면 그곳, 없으면 보험사 홈페이지)
- **응급 카드**: 가족마다 혈액형, 알레르기, 지병, 먹는 약, 주치의, 보호자 연락처, 의사에게 꼭 알릴 것 + 최근 병원 기록 5건 자동 표시. "텍스트 복사"로 문자·카톡에 붙여 넣어 의사에게 보내거나 "크게 보기"로 화면을 보여줄 수 있어요.
- **맛집·볼거리**: 누구나 추천, 추천한 사람 이름 표시, 네이버지도 바로 열기(링크가 없으면 이름+위치로 검색), 가족마다 별점
- **우리 기록**: 언제 어디서 뭘 했는지 일기처럼
- 다른 가족이 올리면 새로고침 없이 바로 보여요.

## 구조

- 화면: `index.html`, `app.js` (빌드 없는 정적 사이트)
- 사진·영상: 구글 드라이브 공유 폴더
- 기록·로그인·기록에 붙인 사진(처방전 등): [Supabase](https://supabase.com) 무료 플랜
- 배포: GitHub Pages (무료, main 브랜치에 올리면 1~2분 뒤 자동 반영)
- 주소: https://jesoon0917-sys.github.io/family-home/

## 미리보기

`config.js`에 Supabase 주소를 넣기 전에는 예시 내용으로 도는 미리보기 모드로 열려요.

## 처음 설정하기 (한 번만, 약 20분)

### 1. Supabase 프로젝트 만들기
1. supabase.com 가입 → **New project** (지역은 Northeast Asia (Seoul) 추천)
2. 왼쪽 **SQL Editor** → `supabase/schema.sql` 내용을 통째로 붙여 넣고 **Run**
3. 이어서 가족 등록 SQL(`supabase/seed.example.sql` 형식, 실제 이름이 든 파일은 저장소 밖에 보관)을 붙여 넣고 **Run**

### 2. 주소와 키를 config.js에 넣기
1. **Project Settings → API** 에서 `Project URL`과 `anon public` 키를 복사
2. `config.js`의 `SUPABASE_URL`, `SUPABASE_ANON_KEY`에 붙여 넣기
   - `service_role` 키는 절대 넣지 마세요.

### 3. 익명 로그인 켜기
1. **Authentication → Sign In / Providers** 에서 **Allow anonymous sign-ins** 켜기 (가입 허용은 기본값 그대로 두기)

### 4. GitHub Pages로 배포
이미 켜져 있어요: 저장소 **Settings → Pages** 에서 Source가 `main` / `/ (root)`.
`config.js`를 고쳐 main에 올리면 1~2분 뒤 https://jesoon0917-sys.github.io/family-home/ 에 반영돼요.

### 5. 가족에게 주소 보내기
가족은 주소를 열고 "누구세요?"에서 자기 이름을 한 번 누르면 끝이에요. 휴대폰을 바꾸거나 브라우저 기록을 지우면 한 번 더 고르면 돼요. 잘못 골랐으면 첫 화면 이름 옆 "바꾸기"를 누르세요.

## 알아 둘 점

- **주소를 아는 사람은 누구나 들어와서 이름을 고르고 건강 기록·보험 정보를 볼 수 있어요.** 주소를 가족 밖에 알리지 마세요. 나중에 가족 암호를 추가할 수 있어요.
- 사진·영상 폴더는 "링크가 있는 누구나 편집"이라 링크가 퍼지면 가족 외 사람도 보고, 올리고, 지울 수 있어요. 순제님이 올린 파일은 순제님 소유라 다른 사람이 완전히 지울 수는 없어요. 건강 관련 사진(처방전, 진단서)은 드라이브 말고 병원 기록에 붙이세요. 그쪽은 로그인한 가족만 봐요.
- 구글 드라이브 무료 공간은 15GB(지메일과 공유)예요. Supabase 무료 저장 공간 1GB는 기록에 붙인 사진에만 쓰여요.
- Supabase 무료 프로젝트는 일주일 동안 아무도 안 쓰면 잠들어요. 대시보드에서 다시 깨우면 데이터는 그대로예요.
- 응급 카드는 가족이 적은 정보예요. 위급하면 먼저 119에 전화하세요.

### 6. (선택) 네이버 정보 자동으로 가져오기
맛집·병원·미용실 이름 옆 "N 네이버에서 찾기"가 주소, 업종, 전화, 위치를 채워 줘요.
1. [네이버 개발자센터](https://developers.naver.com/apps/#/register) → 애플리케이션 등록 → 사용 API **검색** 선택 → 비로그인 오픈 API 서비스 환경에 **WEB 설정**, 주소 `https://jesoon0917-sys.github.io`
2. 나온 Client ID와 Client Secret을 Supabase 비밀값으로 넣기 (Edge Functions → Secrets): `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET`
3. `supabase/functions/naver-local` 함수 배포 (`supabase functions deploy naver-local`)
   - Client Secret은 config.js나 저장소에 절대 넣지 마세요. 함수 안에서만 쓰여요.

### 7. (선택) 가족 지도를 네이버 지도로
[네이버 클라우드](https://www.ncloud.com) → Maps → Application 등록(Dynamic Map, Web 서비스 URL `https://jesoon0917-sys.github.io`) → Client ID를 `config.js`의 `NAVER_MAP_CLIENT_ID`에 넣기
