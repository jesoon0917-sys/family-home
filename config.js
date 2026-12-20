// Supabase 프로젝트 설정 (README.md 2단계 참고)
// anon(public) 키는 브라우저에 공개돼도 괜찮은 키예요. 데이터는 로그인 + 보안 규칙(RLS)으로 지켜집니다.
// service_role 키는 절대 여기에 넣지 마세요.
window.FAMILY_CONFIG = {
  SUPABASE_URL: 'https://YOUR-PROJECT.supabase.co',
  SUPABASE_ANON_KEY: 'YOUR-ANON-KEY',
  // 사진·영상은 구글 드라이브 공유 폴더에 모아요 (링크가 있는 사람은 누구나 보기 가능)
  DRIVE_FOLDER_ID: '1N8ZX8dpiLtuph5BSt2AMHF8Ohs560cZv',
  // 사이트에서 바로 올리는 동영상 한 개 최대 크기(MB). Supabase 무료 플랜은 50이 한도예요.
  // Supabase Pro로 올리고 media 버킷 한도를 500MB로 바꾸면 500으로 고치세요. 드라이브에는 500MB도 바로 올릴 수 있어요.
  MAX_VIDEO_MB: 50,
  // 첫 화면 슬라이드 배너 사진 (banner 폴더에 넣은 파일). 비워 두면 연한 분홍 예시 슬라이드가 나와요.
  // 예: { src: 'banner/01.jpg', caption: '할머니 생신' }
  BANNER_PHOTOS: [],
  // 가족 지도용 네이버 지도 키 (네이버 클라우드 Maps > Application의 Client ID). 비워 두면 임시 지도(오픈스트리트맵)로 보여요.
  NAVER_MAP_CLIENT_ID: ''
};
