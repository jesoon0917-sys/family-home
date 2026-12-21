// 우리 가족 홈 - 화면 동작과 Supabase 연결
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); };
const fmtDate = s => { if (!s) return ''; const [y,m,d] = s.split('-'); return y + '년 ' + Number(m) + '월 ' + Number(d) + '일'; };
const age = b => { if (!b) return ''; const [y,m,d] = b.split('-').map(Number); const t = new Date(); let a = t.getFullYear() - y; if (t.getMonth()+1 < m || (t.getMonth()+1 === m && t.getDate() < d)) a--; return isNaN(a) ? '' : '만 ' + a + '세'; };
const safeUrl = u => /^https:\/\//i.test(u || '') ? u : '';
const MAX_MB = 50;      // 사진·문서 한 개 최대 크기 (Supabase 무료 플랜 한도)
const MAX_FILES = 50;   // 한 번에 올릴 수 있는 사진 수

const cfg = window.FAMILY_CONFIG || {};
const MAX_VIDEO_MB = Number(cfg.MAX_VIDEO_MB) || 50; // 동영상 한 개 최대 크기 (Supabase 유료면 config.js에서 500)
const DEMO = !cfg.SUPABASE_URL || cfg.SUPABASE_URL.includes('YOUR-') || !window.supabase;
if (DEMO) document.body.insertAdjacentHTML('afterbegin', '<div class="demo">미리보기 모드예요. 예시 내용이 보이고, 올린 내용은 새로고침하면 사라져요. 실제로 쓰려면 README의 설정을 마쳐 주세요.</div>');
const sb = DEMO ? makeDemoClient() : window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

// Supabase 설정 전에 화면을 볼 수 있게 하는 메모리 속 가짜 클라이언트 (예시 데이터)
function makeDemoClient() {
  const uid = () => Math.random().toString(36).slice(2, 10);
  const now = Date.now(), iso = d => new Date(now - d * 864e5).toISOString();
  const dd = d => { const x = new Date(now - d * 864e5); return x.getFullYear() + '-' + String(x.getMonth()+1).padStart(2,'0') + '-' + String(x.getDate()).padStart(2,'0'); };
  const FAM = [['박옥경','할머니','A','1950-03-20'],['장순조','아빠','O','1969-12-12'],['장미','고모','A','1973-07-17'],['정진성','고모부'],['장순제','삼촌','O','1985-09-17'],['장민지','큰조카'],['장현지','작은조카'],['태양이','할머니 강아지'],['똘이','아빠 강아지'],['다운이','고모 강아지']]; // 미리보기용 가족 (기록 내용은 모두 예시)
  const M = FAM.map(([n, r, bl = '', bd = null], i) => ({ id: 'm' + i, name: n, relation: r, sort_order: (i + 1) * 10, birth: bd, blood: bl, allergy: '', conditions: '', meds: '', doctor: '', contact: '', notice: '', created_at: iso(30 - i) }));
  const P = (kind, title, d, member_id, data, author) => ({ id: uid(), kind, title, date: dd(d), member_id, data, media: [], author_name: author, created_at: iso(d) });
  const pl = P('place', '해운대 돼지국밥', 5, null, { ptype: '맛집', area: '부산 해운대구', desc: '수육 백반 추천 (예시)', link: '', geo: '35.163100,129.163600', ninfo: { name: '해운대 돼지국밥 (예시)', category: '한식>국밥', road: '부산 해운대구 예시로 12', address: '', phone: '051-000-0000', homepage: '' }, weather: { code: 1, tmax: 11, tmin: 3, rain: 0, place: '' } }, '장민지');
  const db = { members: M, comments: [], reactions: [], profiles: [{ id: 'demo', name: '장미' }], ratings: [
      { id: pl.id + '_a', post_id: pl.id, rater_id: 'a', rater_name: '장민지', stars: 5 },
      { id: pl.id + '_b', post_id: pl.id, rater_id: 'b', rater_name: '장순조', stars: 4 }],
    posts: [
    P('event', '가족 외식 (예시)', -4, null, { time: '오후 6시', where: '해운대', end: '', memo: '' }, '장미'),
    P('event', '제주도 여행 (예시)', -20, null, { time: '', where: '제주', end: dd(-23), memo: '' }, '장순조'),
    P('checkin', '해운대 해수욕장 산책 (예시)', 6, null, { ctype: '볼거리', geo: '35.158700,129.160400', memo: '' }, '장민지'),
    P('notice', '설날 할머니 댁 모임 (예시)', 1, null, { body: '오전 11시까지 모여요. 음식은 각자 한 가지씩!', pin: '고정' }, '장미'),
    P('health', '', 2, 'm1', { hospital: '예시정형외과', geo: '35.158700,129.159900', dept: '정형외과', doctorName: '김OO 원장', symptom: '오른쪽 무릎 통증', content: 'X-ray상 연골이 닳았다고 함', diagnosis: '무릎 관절염 (예시)', treatment: '소염제 2주', next: dd(-3), memo: '' }, '장미'),
    pl,
    Object.assign(P('diary', '제주도 가족여행 첫날 (예시)', 10, null, { where: '성산일출봉', layout: '뉴스레터', desc: '새벽 다섯 시에 일어나 성산일출봉에 올랐어요. 바람이 차가웠지만 다 같이 손잡고 올라가니 금방이었어요.\n\n---꽃\n\n점심에는 바닷가를 걸었어요. 민지랑 현지가 파도 쫓아다니느라 신발이 다 젖었어요.\n\n숙소 앞 꽃길에서 할머니가 제일 예쁘다고 하셨어요. 내년에도 꼭 다시 오기로 약속!', weather: { code: 3, tmax: 12, tmin: 7, rain: 0, place: '' } }, '장순조'), { media: [{ path: 'demo/1.svg', type: 'image' }, { path: 'demo/2.svg', type: 'image' }, { path: 'demo/3.svg', type: 'image' }] }),
    Object.assign(P('post', '할머니 생신 잔치 (예시)', 3, null, { board: '일상', pin: false, html: '<h3>할머니 77번째 생신 🎂</h3><p>온 가족이 모여 <b>할머니 생신</b>을 축하했어요. 미역국은 고모가, 갈비찜은 아빠가 했어요.</p><div class="w-collage w-c3"><img data-path="demo/1.svg"><img data-path="demo/2.svg"><img data-path="demo/3.svg"></div><blockquote class="w-q2">"너희들이 다 모이니 이게 제일 좋은 선물이다" - 할머니</blockquote><div class="w-hr3 w-hrd">✿ ❀ ✿</div><p>다음 모임 메뉴도 정해요!</p><div class="w-poll" data-poll="demo1" data-q="설날 메뉴 뭐 먹을까?" data-opts="갈비찜|잡채|떡국"></div><div class="w-place"><b>📍 할머니 댁</b><span>부산 해운대구</span></div>' }, '장미'), { media: [{ path: 'demo/1.svg', type: 'image' }, { path: 'demo/2.svg', type: 'image' }, { path: 'demo/3.svg', type: 'image' }] }),
    P('history', '고혈압 진단 (예시)', 900, 'm1', { when: '2018년', htype: '질병', hospital: '예시내과', note: '혈압약 복용 중 (예시)' }, '장미'),
    P('insurance', '무배당 건강보험 (예시)', 3, 'm1', { company: 'DB손해보험', policyNo: '', phone: '1588-0100', claimUrl: '', memo: '' }, '장미')
  ] };
  const files = {};
  const q = (table) => {
    const st = { op: 'select', row: null, eq: null };
    const run = () => {
      const t = db[table];
      if (st.op === 'insert') t.push({ id: uid(), created_at: new Date().toISOString(), ...st.row });
      else if (st.op === 'update') { const r = t.find(x => x.id === st.eq); if (r) Object.assign(r, st.row); }
      else if (st.op === 'upsert') { const r = t.find(x => x.id === st.row.id); r ? Object.assign(r, st.row) : t.push(st.row); }
      else if (st.op === 'delete') db[table] = t.filter(x => x.id !== st.eq);
      else { const rows = st.eq ? t.filter(x => x.id === st.eq) : t.slice(); return { data: st.single ? (rows[0] || null) : JSON.parse(JSON.stringify(rows)), error: null }; }
      return { data: null, error: null };
    };
    const b = {
      select() { return b; }, order() { return b; }, limit() { return b; },
      insert(r) { st.op = 'insert'; st.row = r; return b; }, update(r) { st.op = 'update'; st.row = r; return b; },
      upsert(r) { st.op = 'upsert'; st.row = r; return b; }, delete() { st.op = 'delete'; return b; },
      eq(_k, v) { st.eq = v; return b; }, maybeSingle() { st.single = true; return b; },
      then(res, rej) { try { res(run()); } catch (e) { rej(e); } }
    };
    return b;
  };
  return {
    from: q,
    storage: { from: () => ({
      upload: async (path, f) => { files[path] = URL.createObjectURL(f); return { error: null }; },
      remove: async () => ({ error: null }),
      createSignedUrls: async (paths) => ({ data: paths.map(p => ({ path: p, signedUrl: files[p] || (p.startsWith('demo/') ? p : '') })) })
    }) },
    auth: {
      getSession: async () => ({ data: { session: { user: { id: 'demo' } } } }),
      signInAnonymously: async () => ({ data: { session: { user: { id: 'demo' } } }, error: null }),
      signOut: async () => {}, signInWithOtp: async () => ({ error: null })
    },
    channel() { const c = { on() { return c; }, subscribe() { return c; } }; return c; },
    removeChannel() {}
  };
}

const KIND = {photo:'사진·영상', health:'진료 기록', place:'맛집·볼거리', diary:'우리 기록', notice:'공지사항', history:'과거 병력', insurance:'보험', event:'가족 일정', checkin:'체크 포인트', post:'게시글'};
const FEED_KINDS = ['photo','health','place','diary','notice','post'];
const FORM_KINDS = ['event','diary','place','health','history','insurance','notice']; // 사진·영상은 구글 드라이브 폴더로 올려요
const DRIVE_ID = cfg.DRIVE_FOLDER_ID || '';
const DRIVE_URL = DRIVE_ID ? 'https://drive.google.com/drive/folders/' + encodeURIComponent(DRIVE_ID) : '';
const PLACE_TYPES = ['맛집','카페','미용실','병원·약국','볼거리','여행지','숙소','생활','기타'];
const INSURERS = [
 ['삼성화재','https://www.samsungfire.com'],['현대해상','https://www.hi.co.kr'],
 ['DB손해보험','https://www.idbins.com'],['KB손해보험','https://www.kbinsure.co.kr'],['메리츠화재','https://www.meritzfire.com'],
 ['한화손해보험','https://www.hwgeneralins.com'],['롯데손해보험','https://www.lotteins.co.kr'],['흥국화재','https://www.heungkukfire.co.kr'],
 ['NH농협손해보험','https://www.nhfire.co.kr'],['삼성생명','https://www.samsunglife.com'],['한화생명','https://www.hanwhalife.com'],
 ['교보생명','https://www.kyobo.com'],['신한라이프','https://www.shinhanlife.co.kr'],['NH농협생명','https://www.nhlife.co.kr'],
 ['동양생명','https://www.myangel.co.kr'],['미래에셋생명','https://life.miraeasset.com'],['라이나생명','https://www.lina.co.kr'],
 ['AIA생명','https://www.aia.co.kr'],['기타','']
];
const insurerUrl = n => (INSURERS.find(x => x[0] === n) || [])[1] || '';
const geoOf = p => { const m = String(p.geo || '').match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/); return m ? [+m[1], +m[2]] : null; };
const mids = p => p.members?.length ? p.members : p.member ? [p.member] : []; // 한 기록에 가족 여러 명
const whoName = p => mids(p).map(memberName).join(', ');
const hasM = (p, id) => mids(p).includes(id);
const naverAt = (lat, lng, name) => 'https://map.naver.com/p/search/' + encodeURIComponent(name ? name : lat + ',' + lng) + '?c=' + lng + ',' + lat + ',16,0,0,0,dh';
const naverMap = p => safeUrl(p.link) && /naver/i.test(p.link) ? p.link : geoOf(p) && !p.area ? naverAt(geoOf(p)[0], geoOf(p)[1], p.title || p.hospital) : 'https://map.naver.com/p/search/' + encodeURIComponent([p.title || p.hospital, p.area].filter(Boolean).join(' '));
// 바로 길안내: 휴대폰은 네이버 지도 앱 길찾기, 앱이 없거나 컴퓨터면 네이버지도 웹
const llOf = p => geoOf(p) || (p?.ninfo?.lat && p?.ninfo?.lng ? [+p.ninfo.lat, +p.ninfo.lng] : null);
const routeBtn = (name, ll) => name || ll ? `<button type="button" class="nroute" data-route="${esc(JSON.stringify({ n: name || '', ll: ll || null }))}">🧭 바로 길안내</button>` : '';
function goRoute(r) {
  const app = encodeURIComponent(location.hostname || 'family-home'), name = r.n || '목적지';
  const web = r.ll ? naverAt(r.ll[0], r.ll[1], r.n) : 'https://map.naver.com/p/search/' + encodeURIComponent(name);
  if (!/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) return window.open(web, '_blank', 'noopener');
  const scheme = r.ll ? `nmap://route/car?dlat=${r.ll[0]}&dlng=${r.ll[1]}&dname=${encodeURIComponent(name)}&appname=${app}` : `nmap://search?query=${encodeURIComponent(name)}&appname=${app}`;
  let left = false; const hid = () => { left = true; }; document.addEventListener('visibilitychange', hid, { once: true });
  location.href = scheme;
  setTimeout(() => { document.removeEventListener('visibilitychange', hid); if (!left && !document.hidden) location.href = web; }, 1600);
}
const F = {
 checkin:[{k:'ctype',l:'종류',t:'select',opts:['기타','맛집','볼거리','병원']},{k:'title',l:'이름',req:1,ph:'예: 할머니 댁, 공원',naver:1},{k:'date',l:'날짜',t:'date',req:1},{k:'geo',l:'위치 (GPS 체크)',t:'geo'},{k:'memo',l:'메모',t:'area'}],
 event:[{k:'title',l:'일정',req:1,ph:'예: 할머니 생신 모임'},{k:'date',l:'날짜',t:'date',req:1},{k:'end',l:'끝나는 날 (여러 날이면)',t:'date'},{k:'time',l:'시간',ph:'예: 오후 6시'},{k:'member',l:'누구 일정 (선택, 여러 명 가능)',t:'member',multi:1},{k:'where',l:'어디서',ph:'예: 할머니 댁'},{k:'geo',l:'위치 (GPS 체크)',t:'geo'},{k:'memo',l:'메모',t:'area'}],
 photo:[{k:'title',l:'제목',req:1,ph:'예: 할머니 생신 잔치'},{k:'date',l:'날짜',t:'date'},{k:'desc',l:'설명',t:'area'},{k:'files',l:'사진·동영상 (여러 개 가능)',t:'files',accept:'image/*,video/*'}],
 health:[{k:'member',l:'누가 (여러 명 고를 수 있어요)',t:'member',multi:1,req:1},{k:'date',l:'진료 날짜',t:'date',req:1},{k:'hospital',l:'병원 이름',req:1,ph:'예: 서울대병원',naver:1},{k:'geo',l:'위치 (GPS 체크)',t:'geo'},{k:'dept',l:'진료과',ph:'예: 정형외과'},{k:'doctorName',l:'진료 의사',ph:'예: 김OO 교수'},{k:'symptom',l:'어디가 아팠나요',t:'area',ph:'증상, 언제부터'},{k:'content',l:'진료 내용',t:'area',ph:'의사 설명, 검사 결과'},{k:'diagnosis',l:'진단',ph:'의사가 말한 병명'},{k:'treatment',l:'처방·치료',t:'area',ph:'받은 약, 주사, 검사'},{k:'next',l:'다음 진료일',t:'date'},{k:'memo',l:'메모',t:'area'},{k:'files',l:'처방전·진단서·검사지 사진',t:'files',accept:'image/*,application/pdf'}],
 place:[{k:'ptype',l:'종류',t:'select',opts:PLACE_TYPES},{k:'title',l:'이름',req:1,ph:'가게나 장소 이름',naver:1},{k:'area',l:'위치',ph:'예: 부산 해운대구'},{k:'date',l:'다녀온 날',t:'date'},{k:'desc',l:'한 줄 평',t:'area',ph:'추천 메뉴, 꿀팁'},{k:'link',l:'네이버지도 링크 (비워 두면 이름·위치로 자동 검색)',t:'url',ph:'https://naver.me/...'},{k:'geo',l:'위치 (GPS 체크)',t:'geo'},{k:'files',l:'사진',t:'files',accept:'image/*,video/*'}],
 diary:[{k:'date',l:'날짜',t:'date',req:1},{k:'title',l:'제목',req:1,ph:'예: 제주도 가족여행 첫날'},{k:'where',l:'어디서',ph:'예: 제주 서귀포'},{k:'geo',l:'위치 (GPS 체크)',t:'geo'},{k:'desc',l:'무엇을 했나요',t:'area'},{k:'files',l:'사진·동영상',t:'files',accept:'image/*,video/*'},{k:'layout',l:'글 모양',t:'layout'}],
 notice:[{k:'title',l:'제목',req:1,ph:'예: 1월 1일 할머니 댁 모임'},{k:'body',l:'내용',t:'area'},{k:'pin',l:'첫 화면 맨 위에 고정',t:'select',opts:['고정','고정 안 함']}],
 history:[{k:'member',l:'누구 (여러 명 고를 수 있어요)',t:'member',multi:1,req:1},{k:'when',l:'언제',ph:'예: 2019년 3월'},{k:'htype',l:'종류',t:'select',opts:['질병','수술','입원','검사','예방접종','기타']},{k:'title',l:'병명·내용',req:1,ph:'예: 맹장 수술'},{k:'hospital',l:'병원'},{k:'note',l:'메모',t:'area'}],
 insurance:[{k:'member',l:'누구 보험',t:'member',req:1},{k:'company',l:'보험사',t:'select',add:'insurance',opts:INSURERS.map(x => x[0])},{k:'title',l:'상품명',req:1,ph:'예: 무배당 실손의료비보험'},{k:'policyNo',l:'증권번호 (선택)'},{k:'phone',l:'보험사 전화'},{k:'claimUrl',l:'보험 청구 페이지 주소 (선택, 없으면 보험사 홈페이지)',t:'url'},{k:'memo',l:'보장 내용 메모',t:'area'},{k:'files',l:'약관·증권 (PDF, 사진)',t:'files',accept:'application/pdf,image/*'}],
 member:[{k:'name',l:'이름',req:1},{k:'relation',l:'호칭',ph:'예: 엄마·할머니'},{k:'birth',l:'생년월일 (숫자 8자리)',t:'birth',ph:'예: 19500320'},{k:'blood',l:'혈액형',t:'select',opts:['','A','B','O','AB','A+','A-','B+','B-','O+','O-','AB+','AB-','모름']},{k:'allergy',l:'알레르기 (약, 음식)',t:'area',ph:'없으면 "없음"'},{k:'conditions',l:'지병·과거 수술',t:'area',ph:'예: 고혈압, 당뇨, 2019년 맹장 수술'},{k:'meds',l:'지금 먹는 약',t:'area'},{k:'doctor',l:'다니는 병원·주치의',t:'area'},{k:'contact',l:'보호자 연락처',t:'area',ph:'이름과 전화번호'},{k:'notice',l:'의사에게 꼭 알릴 것',t:'area'}]
};

let me = null, myName = '';
let members = [], posts = [], urls = {};
let route = 'home', healthM = 'all', healthTab = 'visits', emM = '', placeT = 'all';
let ratings = [];
let editing = null, curKind = 'photo', keepMedia = [], pendingFiles = [];

const status = t => { $('#status').textContent = t || ''; };
const memberName = id => { const m = members.find(x => x.id === id); return m ? m.name : '(삭제된 가족)'; };
const sortByDate = a => a.slice().sort((x,y) => (y.date||'').localeCompare(x.date||'') || (y.created_at||'').localeCompare(x.created_at||''));
const src = m => urls[m.path] || '';

// DB 행 <-> 화면용 객체
const fromRow = r => ({...(r.data||{}), id:r.id, kind:r.kind, date:r.date||'', title:r.title||'', member:r.member_id||'', media:r.media||[], author:r.author_name||'', created_at:r.created_at, created_by:r.created_by});

function mediaHtml(list, cls) {
  return (list||[]).map(m => {
    const u = esc(src(m));
    if (m.type === 'video') return `<video class="${cls||''}" src="${u}" preload="metadata" muted playsinline data-v="${esc(m.path)}"></video>`;
    if (m.type === 'pdf') return `<a class="${cls||''} pdf" href="${u}" target="_blank" rel="noopener">PDF 열기</a>`;
    return `<img class="${cls||''}" src="${u}" alt="" loading="lazy" data-v="${esc(m.path)}">`;
  }).join('');
}
const actions = p => `<div class="row" style="margin-top:auto;padding-top:8px"><button type="button" class="ghost small" data-edit="${esc(p.id)}">수정</button><button type="button" class="ghost small" data-del="${esc(p.id)}">삭제</button></div>`;
const emptyBox = (title, msg, kind) => `<div class="empty"><h3>${title}</h3><p>${msg}</p>${kind?`<button type="button" data-add="${kind}">첫 글 올리기</button>`:''}</div>`;
const stars = n => { n = Number(n)||0; return n ? `<span class="stars" aria-label="별 ${n}개">${'★'.repeat(n)}${'☆'.repeat(5-n)}</span>` : ''; };
const chips = (el, items, cur, attr) => { el.innerHTML = items.map(([v,l]) => `<button type="button" class="small" data-${attr}="${esc(v)}" aria-pressed="${v===cur}">${esc(l)}</button>`).join(''); };
const by = p => p.author ? ' · ' + esc(p.author) + ' 올림' : '';
const firstImage = p => (p.media||[]).find(x => x.type === 'image');

function allMedia() { const out = []; for (const p of sortByDate(posts)) for (const m of p.media||[]) if (!['health','history','insurance'].includes(p.kind) && m.type !== 'pdf') out.push({m,p}); return out; }

const toBirth = v => { if (!v) return ''; const d = v.replace(/\D/g, ''); if (d.length !== 8) return null;
  const y = +d.slice(0,4), mo = +d.slice(4,6), da = +d.slice(6,8), t = new Date(y, mo - 1, da);
  if (y < 1900 || t.getFullYear() !== y || t.getMonth() !== mo - 1 || t.getDate() !== da || t > new Date()) return null;
  return d.slice(0,4) + '-' + d.slice(4,6) + '-' + d.slice(6,8); };
const isPet = m => /멍멍이|강아지|반려/.test(m.relation || '');
const avName = m => isPet(m) ? (m.name || '?').slice(0, 3) : (m.name || '?').slice(-2);
const EMOJI = [['할머니','👵'],['할아버지','👴'],['고모부','👨'],['이모부','👨'],['아빠','👨'],['엄마','👩'],['고모','👩'],['이모','👩'],['삼촌','🧑'],['조카','🧒']];
const emojiOf = m => isPet(m) ? '🐶' : ((EMOJI.find(([k]) => (m.relation || '').includes(k)) || [, '🙂'])[1]);
const shortRel = m => isPet(m) ? (m.relation || '강아지') : ((m.relation || m.name || '').split(/[·,\s]/)[0] || m.name);
const AV = ['#f2d6d6','#e8d9ea','#f6e3cf','#dfe7ef','#e6ecd9','#f3dfe8'];
const ICON = {
  photo:'<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2"/><path d="m21 17-5-5-8 7"/>',
  health:'<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/>',
  place:'<path d="M7 3v8a3 3 0 0 0 6 0V3M10 3v18M17 3c-2 2-2 6 0 8v10"/>',
  diary:'<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>',
  map:'<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>'
};
function renderNotices() {
  const list = posts.filter(p => p.kind === 'notice').sort((a,b) => (a.pin === '고정' ? 0 : 1) - (b.pin === '고정' ? 0 : 1) || (b.created_at||'').localeCompare(a.created_at||'')).slice(0, 3);
  $('#notices').innerHTML = `<div class="notice"><div class="row" style="justify-content:space-between"><h2 style="font-size:19px">공지사항</h2><button type="button" class="ghost small" data-add="notice">+ 공지 쓰기</button></div>`
    + (list.length ? list.map(p => `<div class="nrow"><span class="tag h" style="flex:none">${p.pin === '고정' ? '고정' : '공지'}</span><div style="flex:1"><b>${esc(p.title)}</b>${p.body ? `<p>${esc(p.body)}</p>` : ''}<span class="meta">${esc(fmtDate(p.date))}${by(p)}</span></div>${actions(p).replace('margin-top:auto;padding-top:8px','')}</div>`).join('') : '<p class="meta" style="margin:0">아직 공지가 없어요. 가족 모임, 경조사, 병원 일정 같은 걸 올려 주세요.</p>') + '</div>';
}

// ---- 가족 캘린더 (첫 화면) ----
let calY = new Date().getFullYear(), calM = new Date().getMonth(), calSel = today();
const ymd = (y, m, d) => y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
function calItems(day) {
  const out = [], md = day.slice(5);
  for (const p of posts) {
    if (p.kind === 'event' && p.date && day >= p.date && day <= (p.end && p.end >= p.date ? p.end : p.date))
      out.push({ c: 'ev', t: p.title, s: [p.time, p.where, whoName(p), p.weather ? wxOf(p.weather.code)[1] + ' ' + p.weather.tmin + '°/' + p.weather.tmax + '°' : ''].filter(Boolean).join(' · '), id: p.id, memo: p.memo || '', rt: p.where || geoOf(p) ? { n: p.where || p.title, ll: geoOf(p) } : null });
    if (p.kind === 'post' && p.cal?.date === day) { const pl = (p.html || '').match(/class="w-place"[^>]*><b>📍\s*([^<]+)</u); out.push({ c: 'ev', t: '✏️ ' + p.title, s: [p.cal.time, p.author].filter(Boolean).join(' · '), open: p.id, rt: pl ? { n: pl[1].replace(/&amp;/g, '&').trim(), ll: null } : null }); }
    if (p.kind === 'health' && p.next === day) out.push({ c: 'hp', t: '🏥 ' + whoName(p) + ' 진료', s: p.hospital || '', rt: p.hospital ? { n: p.hospital, ll: llOf(p) } : null });
  }
  for (const m of members) if (m.birth && m.birth.slice(5) === md) {
    const age = +day.slice(0, 4) - +m.birth.slice(0, 4);
    out.push({ c: 'bd', t: '🎂 ' + m.name + ' 생일', s: isPet(m) ? '' : age + '번째 생일' });
  }
  return out;
}
function renderCalendar() {
  const box = $('#cal'); if (!box) return;
  const first = new Date(calY, calM, 1).getDay(), days = new Date(calY, calM + 1, 0).getDate(), t = today();
  let cells = '';
  for (let i = 0; i < first; i++) cells += '<span class="cblank"></span>';
  for (let d = 1; d <= days; d++) {
    const key = ymd(calY, calM, d), items = calItems(key), dow = (first + d - 1) % 7;
    cells += `<button type="button" class="cd${key === t ? ' today' : ''}${key === calSel ? ' sel' : ''}${dow === 0 ? ' sun' : dow === 6 ? ' sat' : ''}" data-day="${key}" aria-label="${calM + 1}월 ${d}일${items.length ? ', 일정 ' + items.length + '개' : ''}"><b>${d}</b>`
      + `<span class="dots">${items.slice(0, 3).map(x => `<i class="${x.c}"></i>`).join('')}</span>`
      + (items[0] ? `<small class="${items[0].c}">${esc(items[0].t.replace(/^(🎂|🏥) /u, ''))}</small>` : '') + '</button>';
  }
  const sel = calItems(calSel), [, sm, sd] = calSel.split('-');
  box.innerHTML = `<div class="row" style="justify-content:space-between;align-items:center"><h2 style="font-size:19px">가족 캘린더</h2>
    <div class="row calnav" style="gap:4px"><button type="button" class="ghost small" data-cal="-1" aria-label="이전 달">‹</button><select id="calYs" aria-label="년도">${Array.from({ length: 21 }, (_, k) => calY - 10 + k).map(y => `<option value="${y}"${y === calY ? ' selected' : ''}>${y}년</option>`).join('')}</select><select id="calMs" aria-label="월">${Array.from({ length: 12 }, (_, k) => `<option value="${k}"${k === calM ? ' selected' : ''}>${k + 1}월</option>`).join('')}</select><button type="button" class="ghost small" data-cal="1" aria-label="다음 달">›</button><button type="button" class="ghost small" data-caltoday="1">오늘</button></div></div>
    <div class="cgrid">${['일','월','화','수','목','금','토'].map((w, i) => `<span class="cw${i === 0 ? ' sun' : i === 6 ? ' sat' : ''}">${w}</span>`).join('')}${cells}</div>
    <div class="cday"><div class="row" style="justify-content:space-between"><b>${+calSel.slice(0, 4) !== new Date().getFullYear() ? calSel.slice(0, 4) + '년 ' : ''}${+sm}월 ${+sd}일 (${'일월화수목금토'[new Date(calSel).getDay()]})</b><button type="button" class="ghost small" data-addevent="${calSel}">자세히 등록</button></div>
    ${sel.length ? sel.map(x => `<div class="crow"><i class="${x.c}"></i><div style="flex:1;min-width:0"><b>${esc(x.t)}</b>${x.s ? `<span class="meta"> ${esc(x.s)}</span>` : ''}${x.memo ? `<div class="meta">${esc(x.memo)}</div>` : ''}${x.rt ? `<div style="margin-top:4px">${routeBtn(x.rt.n, x.rt.ll)}</div>` : ''}</div>${x.id ? `<button type="button" class="ghost small" data-edit="${esc(x.id)}">수정</button>` : ''}${x.open ? `<button type="button" class="ghost small" data-openpost="${esc(x.open)}">글 보기</button>` : ''}</div>`).join('') : '<p class="meta" style="margin:0 0 4px">일정이 없어요. 아래에 바로 적어 보세요.</p>'}
    <form class="cquick" id="calQuick" data-day="${calSel}" autocomplete="off"><input name="t" maxlength="60" placeholder="${+sm}월 ${+sd}일에 뭐가 있나요? (예: 가족 외식)" required aria-label="간단 내용">
      <div class="row cq2"><input name="w" maxlength="80" placeholder="장소 (선택, 예: 해운대 할매국밥)" aria-label="장소"><button type="button" class="ghost small" data-calgps="1" title="지금 있는 곳을 장소로">📍 지금 위치</button></div>
      <input type="hidden" name="g"><div class="row" style="justify-content:space-between;align-items:center"><span class="meta" id="calQmsg"></span><button type="submit" class="small">등록</button></div></form></div>`;
}



// ---- 보험금 청구: 네이버페이 보험금 청구(여러 보험사 한곳 접수)로 바로 연결 ----
const NAVER_CLAIM = 'https://m.search.naver.com/search.naver?query=%EB%84%A4%EC%9D%B4%EB%B2%84%ED%8E%98%EC%9D%B4+%EB%B3%B4%ED%97%98%EA%B8%88+%EC%B2%AD%EA%B5%AC';
const claimBtn = (cls = '') => `<a class="btn nclaim ${cls}" href="${NAVER_CLAIM}" target="_blank" rel="noopener">N 보험금 청구하기</a>`;

// ---- 네이버 지역 검색 (Supabase 함수 naver-local, 키는 서버에만) ----
const catToType = c => /음식|한식|중식|일식|양식|분식|고기|육류|해물|치킨|피자|뷔페|요리|술집|주점/.test(c) ? '맛집' : /카페|디저트|베이커리|제과/.test(c) ? '카페' : /미용|헤어|네일|피부관리|뷰티/.test(c) ? '미용실' : /병원|의원|약국|치과|한의원|의료/.test(c) ? '병원·약국' : /관광|명소|공원|박물관|전시|해수욕장|산|테마/.test(c) ? '볼거리' : /숙박|호텔|펜션|리조트|모텔/.test(c) ? '숙소' : '생활';
async function naverSearch(q) {
  if (DEMO || !sb.functions) throw new Error('demo');
  const { data, error } = await sb.functions.invoke('naver-local', { body: { q } });
  if (error || data?.error) throw new Error(data?.error || error.message || '검색 실패');
  return data.items || [];
}
async function doNaverSearch(k) {
  const inp = $('#f_' + k), box = $('#nres'), q = (inp?.value || '').trim() + ($('#f_area')?.value ? ' ' + $('#f_area').value.trim() : '');
  if (!q.trim()) { box.innerHTML = '<p class="meta">먼저 이름을 적어 주세요.</p>'; return; }
  box.innerHTML = '<p class="meta">네이버에서 찾는 중…</p>';
  let items;
  try { items = await naverSearch(q.trim()); }
  catch (e) {
    box.innerHTML = e.message === 'demo' ? `<p class="meta">네이버 검색 연결 전이라 네이버지도에서 직접 찾아볼 수 있게 열어 드려요. <a href="https://map.naver.com/p/search/${encodeURIComponent(q.trim())}" target="_blank" rel="noopener">네이버지도에서 "${esc(q.trim())}" 보기</a></p>` : `<p class="err">${esc(e.message)}</p>`;
    return;
  }
  box._items = items;
  box.innerHTML = items.length ? items.map((it, i) => `<button type="button" class="nitem" data-npick="${i}"><b>${esc(it.name)}</b><span>${esc(it.category)}</span><small>${esc(it.road || it.address)}${it.phone ? ' · ' + esc(it.phone) : ''}</small></button>`).join('') : '<p class="meta">찾은 곳이 없어요. 지역 이름을 같이 적어 보세요.</p>';
}
function pickNaver(i) {
  const box = $('#nres'), it = box._items?.[i]; if (!it) return;
  const set = (k, v) => { const el = $('#f_' + k); if (el && v != null && v !== '') el.value = v; };
  if (curKind === 'health') set('hospital', it.name); else set('title', it.name);
  set('area', it.road || it.address);
  if (curKind === 'place') { set('ptype', catToType(it.category)); set('link', 'https://map.naver.com/p/search/' + encodeURIComponent(it.name + ' ' + (it.road || it.address).split(' ').slice(0, 2).join(' '))); }
  if (curKind === 'checkin') set('ctype', /병원|의원|약국|치과/.test(it.category) ? '병원' : catToType(it.category) === '맛집' ? '맛집' : catToType(it.category) === '볼거리' ? '볼거리' : '기타');
  if (it.lat && it.lng && !$('#f_geo')?.value) { set('geo', it.lat + ',' + it.lng); const t = $('#geoTxt'); if (t) t.textContent = '📍 네이버 위치 저장됨'; }
  $('#f_ninfo').value = JSON.stringify({ name: it.name, category: it.category, road: it.road, address: it.address, phone: it.phone, homepage: it.link, at: today() });
  box.innerHTML = `<p class="nok">✓ ${esc(it.name)} 정보를 가져왔어요 (${esc(it.category)})</p>`;
}
const ninfoHtml = p => { const n = p.ninfo; if (!n?.name) return ''; return `<div class="ninfo"><span class="nb">N</span><div>${n.category ? `<b>${esc(n.category)}</b>` : ''}${n.road || n.address ? `<div>${esc(n.road || n.address)}</div>` : ''}${n.phone ? `<div><a href="tel:${esc(n.phone.replace(/[^\d+]/g, ''))}">${esc(n.phone)}</a></div>` : ''}${safeUrl(n.homepage) ? `<div><a href="${esc(n.homepage)}" target="_blank" rel="noopener">홈페이지</a></div>` : ''}</div></div>`; };
async function refreshNaverAll(btn) {
  const list = posts.filter(p => p.kind === 'place' && !p.ninfo?.name);
  if (!list.length) { alert('모든 장소에 이미 네이버 정보가 있어요.'); return; }
  btn.disabled = true; let ok = 0;
  for (const [i, p] of list.entries()) {
    btn.textContent = `불러오는 중 ${i + 1}/${list.length}`;
    try {
      const it = (await naverSearch([p.title, p.area].filter(Boolean).join(' ')))[0]; if (!it) continue;
      const data = { ...Object.fromEntries(Object.entries(p).filter(([key]) => !['id','kind','date','title','member','media','author','created_at','created_by','_x'].includes(key))) };
      data.ninfo = { name: it.name, category: it.category, road: it.road, address: it.address, phone: it.phone, homepage: it.link, at: today() };
      if (!data.area) data.area = it.road || it.address; if (!data.geo && it.lat) data.geo = it.lat + ',' + it.lng;
      await sb.from('posts').update({ data }).eq('id', p.id); ok++;
    } catch (e) { if (e.message === 'demo') { alert('네이버 검색은 Supabase 연결과 네이버 키 설정 뒤에 쓸 수 있어요.'); break; } }
  }
  btn.disabled = false; btn.textContent = 'N 네이버 정보 불러오기'; if (ok) { await loadAll(); alert(ok + '곳의 네이버 정보를 가져왔어요.'); }
}

// ---- 그날 그곳의 날씨 (Open-Meteo, 키 없이 무료) ----
const WX_KINDS = ['diary','place','health','checkin','event'];
const WX = [[0,'☀️','맑음'],[1,'🌤️','대체로 맑음'],[2,'⛅','구름 조금'],[3,'☁️','흐림'],[45,'🌫️','안개'],[48,'🌫️','안개'],[51,'🌦️','이슬비'],[53,'🌦️','이슬비'],[55,'🌦️','이슬비'],[56,'🌧️','어는 비'],[57,'🌧️','어는 비'],[61,'🌧️','비'],[63,'🌧️','비'],[65,'🌧️','큰비'],[66,'🌧️','어는 비'],[67,'🌧️','어는 비'],[71,'🌨️','눈'],[73,'🌨️','눈'],[75,'❄️','큰눈'],[77,'🌨️','싸락눈'],[80,'🌦️','소나기'],[81,'🌦️','소나기'],[82,'⛈️','강한 소나기'],[85,'🌨️','눈 소나기'],[86,'🌨️','눈 소나기'],[95,'⛈️','뇌우'],[96,'⛈️','뇌우·우박'],[99,'⛈️','뇌우·우박']];
const wxOf = c => WX.find(x => x[0] === c) || [c, '🌡️', '날씨'];
async function geocodeKo(text) {
  const words = String(text || '').split(/[\s,·]+/).filter(Boolean);
  for (const w of [words.slice(0, 2).join(' '), ...words]) {
    if (!w) continue;
    try {
      const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=ko&name=' + encodeURIComponent(w.replace(/(특별시|광역시|특별자치시|특별자치도|시|군|구|도)$/, '') || w));
      const j = await r.json(); const g = j.results?.[0];
      if (g) return [g.latitude, g.longitude, g.name];
    } catch (e) {}
  }
  return null;
}
async function fetchWeather(date, d) {
  try {
    let ll = geoOf(d), place = '';
    if (!ll) { const g = await geocodeKo(d.area || d.where || ''); if (g) { ll = [g[0], g[1]]; place = g[2]; } }
    if (!ll) return null;
    const ago = (Date.now() - new Date(date + 'T12:00:00+09:00').getTime()) / 864e5;
    if (ago < -15) return null; // 16일보다 먼 미래는 예보가 없어요
    const base = ago > 80 ? 'https://archive-api.open-meteo.com/v1/archive' : 'https://api.open-meteo.com/v1/forecast';
    const u = `${base}?latitude=${ll[0].toFixed(3)}&longitude=${ll[1].toFixed(3)}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FSeoul&start_date=${date}&end_date=${date}`;
    const j = await (await fetch(u)).json(), dy = j.daily;
    if (!dy || dy.weather_code?.[0] == null) return null;
    return { code: dy.weather_code[0], tmax: Math.round(dy.temperature_2m_max[0]), tmin: Math.round(dy.temperature_2m_min[0]), rain: Math.round((dy.precipitation_sum[0] || 0) * 10) / 10, place, forecast: ago < 0 };
  } catch (e) { return null; }
}
const wxHtml = p => { const w = p.weather; if (!w || w.code == null) return ''; const [, ic, tx] = wxOf(w.code);
  return `<span class="wx" title="그날 날씨${w.place ? ' (' + esc(w.place) + ' 기준)' : ''}${w.forecast ? ', 예보' : ''}">${ic} ${tx} ${w.tmin}°/${w.tmax}°${w.rain ? ' · 비 ' + w.rain + 'mm' : ''}${w.forecast ? ' (예보)' : ''}</span>`; };

// ---- 가족 지도 (네이버 지도, 키가 없으면 오픈스트리트맵으로 임시 표시) ----
const MAP_CATS = [['all','전체'],['맛집','맛집'],['볼거리','볼거리'],['병원','병원'],['기타','기타']];
let mapCat = 'all', mapObj = null, mapKind = '', mapMarkers = [], mapLoading = null;
const catOf = p => p.kind === 'health' ? '병원' : p.kind === 'checkin' ? (p.ctype || '기타') : ['맛집','카페'].includes(p.ptype) ? '맛집' : ['볼거리','여행지','숙소'].includes(p.ptype) ? '볼거리' : '기타';
const CAT_COLOR = {맛집:'#d9789a', 볼거리:'#5a8fb8', 병원:'#8a5fb0', 기타:'#c99a3e'};
const CAT_EMOJI = {맛집:'🍽️', 볼거리:'🏞️', 병원:'🏥', 기타:'📍'};
const mapPoints = () => posts.filter(p => ['place','health','checkin'].includes(p.kind) && geoOf(p)).map(p => ({ p, ll: geoOf(p), cat: catOf(p), name: p.kind === 'health' ? (p.hospital || '병원') + ' · ' + whoName(p) : p.title }));
const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
function loadMapLib() {
  if (mapLoading) return mapLoading;
  const key = cfg.NAVER_MAP_CLIENT_ID;
  mapLoading = (async () => {
    if (key) {
      try {
        window.navermap_authFailure = () => { $('#mapNote').textContent = '네이버 지도 키 인증에 실패했어요. 네이버 클라우드에서 Web 서비스 URL에 이 주소를 등록했는지 확인해 주세요.'; };
        await loadScript('https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=' + encodeURIComponent(key));
        if (window.naver?.maps) return 'naver';
      } catch (e) {}
    }
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'vendor/leaflet/leaflet.css'; document.head.appendChild(css);
    await loadScript('vendor/leaflet/leaflet.js');
    return 'leaflet';
  })();
  return mapLoading;
}
async function renderMap() {
  chips($('#mapFilter'), MAP_CATS, mapCat, 'mcat');
  const pts = mapPoints().filter(x => mapCat === 'all' || x.cat === mapCat);
  $('#mapList').innerHTML = pts.length ? sortByDate(pts.map(x => Object.assign(x.p, { _x: x }))).map(p => { const x = p._x; return `<div class="item"><div class="ph" style="background:${CAT_COLOR[x.cat]}22">${CAT_EMOJI[x.cat]}</div>
    <div style="flex:1"><span class="tag">${esc(x.cat)}</span><h3 style="margin-top:6px">${esc(x.name)}</h3><p class="meta">${esc(fmtDate(p.date))}${by(p)}</p>${wxHtml(p)}
    <div class="row" style="margin-top:6px"><button type="button" class="ghost small" data-mapgo="${esc(p.id)}">지도에서 보기</button><a class="naver" href="${esc(naverAt(x.ll[0], x.ll[1], x.name.split(' · ')[0]))}" target="_blank" rel="noopener">N 네이버지도</a>${routeBtn(x.name.split(' · ')[0], x.ll)}</div></div></div>`; }).join('')
    : emptyBox('아직 체크 포인트가 없어요', '맛집이나 병원에서 "여기 체크"를 누르면 위치가 남아요.', 'checkin');
  const el = $('#mapBox');
  try { mapKind = await loadMapLib(); } catch (e) { el.innerHTML = '<p class="meta" style="padding:20px">지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>'; return; }
  if (route !== 'map') return;
  $('#mapNote').textContent = mapKind === 'naver' ? '' : '지금은 임시 지도예요. config.js에 네이버 지도 키를 넣으면 네이버 지도로 바뀌어요. 각 장소의 "N 네이버지도"는 지금도 네이버로 열려요.';
  const center = pts[0]?.ll || [37.5665, 126.978];
  if (!mapObj) {
    if (mapKind === 'naver') mapObj = new naver.maps.Map(el, { center: new naver.maps.LatLng(center[0], center[1]), zoom: 13 });
    else { mapObj = L.map(el).setView(center, 13); L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(mapObj); }
  } else if (mapKind === 'leaflet') setTimeout(() => mapObj.invalidateSize(), 50);
  mapMarkers.forEach(m => mapKind === 'naver' ? m.setMap(null) : m.remove()); mapMarkers = [];
  const pin = x => `<div class="pin" style="--c:${CAT_COLOR[x.cat]}"><span>${CAT_EMOJI[x.cat]}</span><b>${esc(x.name.split(' · ')[0])}</b></div>`;
  for (const x of pts) {
    if (mapKind === 'naver') {
      const mk = new naver.maps.Marker({ position: new naver.maps.LatLng(x.ll[0], x.ll[1]), map: mapObj, icon: { content: pin(x), anchor: new naver.maps.Point(16, 40) } });
      naver.maps.Event.addListener(mk, 'click', () => window.open(naverAt(x.ll[0], x.ll[1], x.name.split(' · ')[0]), '_blank', 'noopener'));
      mk._id = x.p.id; mapMarkers.push(mk);
    } else {
      const mk = L.marker(x.ll, { icon: L.divIcon({ html: pin(x), className: 'pinwrap', iconSize: null, iconAnchor: [16, 40] }) }).addTo(mapObj)
        .bindPopup(`<b>${esc(x.name)}</b><br>${esc(fmtDate(x.p.date))}<br><a href="${esc(naverAt(x.ll[0], x.ll[1], x.name.split(' · ')[0]))}" target="_blank" rel="noopener">네이버지도에서 열기</a>`);
      mk._id = x.p.id; mapMarkers.push(mk);
    }
  }
  if (pts.length > 1) {
    if (mapKind === 'naver') { const b = new naver.maps.LatLngBounds(); pts.forEach(x => b.extend(new naver.maps.LatLng(x.ll[0], x.ll[1]))); mapObj.fitBounds(b, { top: 40, right: 40, bottom: 40, left: 40 }); }
    else mapObj.fitBounds(pts.map(x => x.ll), { padding: [40, 40] });
  } else if (pts.length === 1) mapKind === 'naver' ? mapObj.setCenter(new naver.maps.LatLng(center[0], center[1])) : mapObj.setView(center, 15);
}
function mapFocus(id) {
  const x = mapPoints().find(v => v.p.id === id); if (!x || !mapObj) return;
  $('#mapBox').scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (mapKind === 'naver') { mapObj.setCenter(new naver.maps.LatLng(x.ll[0], x.ll[1])); mapObj.setZoom(16); }
  else { mapObj.setView(x.ll, 16); mapMarkers.find(m => m._id === id)?.openPopup(); }
}
function getGPS() {
  return new Promise((ok, no) => {
    if (!navigator.geolocation) return no(new Error('이 브라우저는 위치 기능을 지원하지 않아요.'));
    navigator.geolocation.getCurrentPosition(p => ok(p.coords.latitude.toFixed(6) + ',' + p.coords.longitude.toFixed(6)),
      e => no(new Error(e.code === 1 ? '위치 권한이 꺼져 있어요. 브라우저 주소창의 자물쇠를 눌러 위치를 허용해 주세요.' : '위치를 찾지 못했어요. 잠시 뒤 다시 눌러 주세요.')),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  });
}
async function checkHere(btn) {
  const old = btn.textContent; btn.disabled = true; btn.textContent = '위치 찾는 중…';
  try { const geo = await getGPS(); $('#checkDlg').dataset.geo = geo; $('#checkDlg').showModal(); }
  catch (e) { alert(e.message); }
  finally { btn.disabled = false; btn.textContent = old; }
}
function renderHome() {
  renderNotices();
  renderCalendar();
  $('#sosMembers').innerHTML = members.map((m, i) => `<button type="button" data-em="${esc(m.id)}" aria-label="${esc(m.name)} 응급 카드"><span class="av${isPet(m) && (m.name||'').length > 2 ? ' sm' : ''}" style="background:${AV[i % AV.length]}">${esc(avName(m))}<i class="em" aria-hidden="true">${emojiOf(m)}</i></span>${esc(shortRel(m))}</button>`).join('')
    + `<button type="button" data-addmember="1" aria-label="가족 추가"><span class="av" style="background:var(--card);color:var(--sub)">+</span>추가</button>`;
  const cnt = k => posts.filter(p => p.kind === k).length;
  const t = today();
  const nextVisit = posts.filter(p => p.kind === 'health' && p.next && p.next >= t).sort((a,b) => a.next.localeCompare(b.next))[0];
  const lastDiary = sortByDate(posts.filter(p => p.kind === 'diary'))[0];
  const md = s => { if (!s) return ''; const [,m,d] = s.split('-'); return Number(m) + '월 ' + Number(d) + '일'; };
  const tiles = [
    ['#album', 'photo', '#fbe3e3', '사진·글', '글 ' + posts.filter(p => p.kind === 'post').length + '개'],
    ['#health', 'health', '#efe1f0', '건강·병원', nextVisit ? md(nextVisit.next) + ' ' + whoName(nextVisit) + ' 진료' : '기록 ' + cnt('health') + '건'],
    ['#places', 'place', '#f8ead9', '맛집·볼거리', '추천 ' + cnt('place') + '곳'],
    ['#diary', 'diary', '#e3ebf2', '우리 기록', lastDiary ? lastDiary.title : '첫 기록을 남겨 보세요'],
    ['#map', 'map', '#e2efe6', '가족 지도', '체크 포인트 ' + mapPoints().length + '곳']
  ];
  $('#tiles').innerHTML = tiles.map(([h,k,bg,l,sub]) => `<a class="tile" href="${h}"><span class="ic" style="background:${bg}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg></span><span><b>${l}</b><span class="meta">${esc(sub)}</span></span></a>`).join('');
  const recent = sortByDate(posts.filter(p => FEED_KINDS.includes(p.kind) && p.kind !== 'notice')).slice(0, 6);
  $('#feed').innerHTML = recent.length ? recent.map(p => {
    const m = firstImage(p);
    const title = p.kind === 'health' ? whoName(p) + ' · ' + (p.hospital||'') : p.title;
    return `<div class="item"${p.kind === 'post' ? ` data-open="${esc(p.id)}" style="cursor:pointer"` : ''}>${m && p.kind!=='health' ? `<img src="${esc(src(m))}" alt="" loading="lazy" data-v="${esc(m.path)}">` : `<div class="ph">${esc(KIND[p.kind].slice(0,2))}</div>`}
    <div><span class="tag ${p.kind==='health'?'h':''}">${esc(KIND[p.kind])}</span><h3 style="margin-top:6px">${esc(title)}</h3><p class="meta">${esc(fmtDate(p.date))}${by(p)}</p>${wxHtml(p)}</div></div>`;
  }).join('') : emptyBox('아직 올라온 소식이 없어요', '아래 가운데 + 버튼으로 첫 기록을 남겨 보세요. 사진·영상은 "사진" 메뉴의 드라이브 폴더에 올려요.', 'diary');
}
const BOARDS = ['일상','여행','사진','맛집','요리','건강','육아','반려견','자유'];
let boardF = 'all', albumTab = 'posts', comments = [], reactions = [];
window.FamilyMediaUrl = p => urls[p] || '';
const postCover = p => { const m = (p.media || []).find(x => x.type === 'image'); return m ? src(m) : ''; };
const excerpt = html => { const t = new DOMParser().parseFromString(html || '', 'text/html').body.textContent || ''; return t.replace(/\s+/g, ' ').trim().slice(0, 90); };
const likesOf = id => reactions.filter(r => r.post_id === id && r.kind === 'like');
function renderAlbum() {
  const fr = $('#driveFrame'); $('#driveOpen').href = DRIVE_URL || '#';
  document.querySelectorAll('#albumTabs [data-atab]').forEach(b => b.setAttribute('aria-selected', b.dataset.atab === albumTab));
  $('#postsWrap').hidden = albumTab !== 'posts'; $('#galleryWrap').hidden = albumTab !== 'gallery'; $('#driveWrap').hidden = albumTab !== 'drive';
  if (albumTab === 'drive' && DRIVE_ID && !fr.src) fr.src = 'https://drive.google.com/embeddedfolderview?id=' + encodeURIComponent(DRIVE_ID) + '#grid';
  chips($('#boardFilter'), [['all', '전체'], ...BOARDS.map(b => [b, b])], boardF, 'bf');
  const list = posts.filter(p => p.kind === 'post' && (boardF === 'all' || p.board === boardF)).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (b.created_at || '').localeCompare(a.created_at || ''));
  $('#postList').innerHTML = list.length ? list.map(p => { const cv = postCover(p), nc = comments.filter(c => c.post_id === p.id).length, nl = likesOf(p.id).length;
    return `<article class="pcard${p.pin ? ' pinned' : ''}" data-open="${esc(p.id)}" tabindex="0">${cv ? `<img src="${esc(cv)}" alt="" loading="lazy">` : ''}<div class="pc-b"><div class="row" style="gap:6px">${p.pin ? '<span class="tag h">공지</span>' : ''}<span class="tag">${esc(p.board || '일상')}</span></div><h3>${esc(p.title)}</h3><p class="meta pc-ex">${esc(excerpt(p.html))}</p><p class="meta">${esc(p.author || '')} · ${esc(fmtDate(p.date))} · ♡ ${nl} · 💬 ${nc}</p></div></article>`; }).join('')
    : emptyBox('아직 글이 없어요', '위의 "글쓰기"로 사진과 이야기를 올려 보세요.', '');
  const all = allMedia();
  $('#album').innerHTML = all.length ? all.map(({m,p}) => `<figure>${mediaHtml([m])}<figcaption>${esc(p.title||'')} · ${esc(fmtDate(p.date))}</figcaption></figure>`).join('') : '<p class="meta">글에 올린 사진이 여기 모여요.</p>';
}
// 사진 줄이기: 긴 쪽 2048px, 용량 아끼기 (GIF는 그대로)
async function shrink(f) {
  if (!f.type.startsWith('image/') || f.type === 'image/gif' || f.size < 900 * 1024) return f;
  try { const bm = await createImageBitmap(f); const s = Math.min(1, 2048 / Math.max(bm.width, bm.height)); const c = document.createElement('canvas'); c.width = Math.round(bm.width * s); c.height = Math.round(bm.height * s); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    const bl = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86)); return bl && bl.size < f.size ? new File([bl], f.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }) : f; } catch (e) { return f; }
}
async function writePost(p) {
  if (!window.FamilyWriter) return;
  window.FAMILY_MAX_VIDEO_MB = MAX_VIDEO_MB;
  const r = await FamilyWriter.open({ post: p ? { title: p.title, board: p.board, pin: p.pin, html: p.html } : null, boards: BOARDS, naverSearch: (DEMO ? null : naverSearch) });
  if (!r) return;
  status('올리는 중…');
  try {
    let html = r.html; const paths = {};
    const used = [...html.matchAll(/data-pend="(\d+)"/g)].map(x => +x[1]);
    for (const [k, i] of [...new Set(used)].entries()) { status(`사진·영상 올리는 중 ${k + 1}/${new Set(used).size}`); const f = await shrink(r.files[i]); if (f.size > (f.type.startsWith('video/') ? MAX_VIDEO_MB : MAX_MB) * 1048576) throw { message: `"${f.name}" 파일이 너무 커요.` }; paths[i] = await uploadFile(f); }
    html = html.replace(/data-pend="(\d+)"/g, (_, i) => paths[i] ? `data-path="${paths[i].path}"` : '');
    html = FamilyWriter.sanitize(html);
    const media = [...html.matchAll(/<(img|video)[^>]*data-path="([^"]+)"/g)].map(x => ({ path: x[2], type: x[1] === 'video' ? 'video' : 'image' }));
    const row = { kind: 'post', title: r.title, date: p?.date || today(), member_id: null, data: { board: r.board, pin: r.pin, ...(r.cal ? { cal: r.cal } : {}), html, ...(p?.weather ? { weather: p.weather } : {}) }, media };
    const q = p ? sb.from('posts').update({ ...row, edited_at: new Date().toISOString() }).eq('id', p.id) : sb.from('posts').insert({ ...row, created_by: me.id, author_name: myName });
    const { error } = await q; if (error) throw error;
    if (p) { const gone = (p.media || []).filter(m => !media.some(x => x.path === m.path)).map(m => m.path); if (gone.length) await sb.storage.from('media').remove(gone); }
    status(''); await loadAll(); if (route !== 'album') location.hash = 'album';
  } catch (e) { status('올리지 못했어요: ' + (e.message || e)); }
}
function pollHtml(el) {
  const id = el.dataset.poll, q = el.dataset.q, opts = (el.dataset.opts || '').split('|'), votes = reactions.filter(r => r.kind === 'vote:' + id), mine = votes.find(v => v.user_id === me?.id), total = votes.length;
  return `<div class="w-poll on"><b>📊 ${esc(q)}</b>${opts.map((o, i) => { const n = votes.filter(v => +v.value === i).length, pct = total ? Math.round(n / total * 100) : 0;
    return `<button type="button" class="pv${mine && +mine.value === i ? ' mine' : ''}" data-vote="${esc(id)}" data-vi="${i}"><span class="bar" style="width:${pct}%"></span><span>${esc(o)}</span><small>${n}명 ${pct}%</small></button>`; }).join('')}<small class="meta">${total}명 참여${mine ? ' · 다시 누르면 바꿀 수 있어요' : ''} · ${esc(votes.map(v => v.user_name).join(', '))}</small></div>`;
}
let openPostId = null;
function openPost(id) {
  const p = posts.find(x => x.id === id); if (!p) return; openPostId = id;
  let d = $('#postDlg'); if (!d) { d = document.createElement('dialog'); d.id = 'postDlg'; d.className = 'pview'; document.body.appendChild(d); }
  const box = document.createElement('div'); box.innerHTML = FamilyWriter.sanitize(p.html || '');
  box.querySelectorAll('img[data-path],video[data-path]').forEach(el => { el.src = urls[el.dataset.path] || ''; if (el.tagName === 'IMG') { el.loading = 'lazy'; el.dataset.v = el.dataset.path; } else { el.controls = true; el.playsInline = true; } });
  box.querySelectorAll('.w-poll').forEach(el => { el.outerHTML = pollHtml(el); });
  box.querySelectorAll('.w-place').forEach(el => { const nm = (el.querySelector('b')?.textContent || '').replace(/^📍\s*/u, '').trim(); if (nm) el.insertAdjacentHTML('beforeend', routeBtn(nm, null)); });
  const likes = likesOf(id), iLike = likes.some(l => l.user_id === me?.id), cs = comments.filter(c => c.post_id === id).sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
  d.innerHTML = `<div class="pv-top"><button type="button" class="ghost small" data-pv="close">← 목록</button><div class="row" style="gap:6px"><button type="button" class="ghost small" data-pv="edit">수정</button><button type="button" class="ghost small" data-del="${esc(id)}">삭제</button></div></div>
    <article class="pv-body"><div class="row" style="gap:6px">${p.pin ? '<span class="tag h">공지</span>' : ''}<span class="tag">${esc(p.board || '일상')}</span></div><h1 class="pv-title">${esc(p.title)}</h1>
    <p class="meta">${esc(p.author || '')} · ${esc(fmtDate(p.date))}${p.edited_at ? ' · 수정됨' : ''}</p><div class="w-doc">${box.innerHTML}</div>
    <div class="pv-like"><button type="button" class="${iLike ? 'on' : ''}" data-like="${esc(id)}">${iLike ? '♥' : '♡'} 좋아요 ${likes.length}</button><span class="meta">${esc(likes.map(l => l.user_name).join(', '))}</span></div>
    <section class="pv-cm"><h3>댓글 ${cs.length}</h3>${cs.map(c => `<div class="cm"><b>${esc(c.author_name)}</b><p>${esc(c.body)}</p><span class="meta">${esc(new Date(c.created_at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }))}${c.created_by === me?.id ? ` · <button type="button" class="linkb" data-delcm="${esc(c.id)}">지우기</button>` : ''}</span></div>`).join('') || '<p class="meta">첫 댓글을 남겨 주세요.</p>'}
    <form class="cm-form" data-cmform="${esc(id)}"><textarea name="body" rows="2" maxlength="1000" placeholder="${esc(myName || '')}님, 댓글을 남겨 주세요" required></textarea><button type="submit">등록</button></form></section></article>`;
  if (!d.open) d.showModal();
}
document.addEventListener('click', e => { const c = e.target.closest('[data-open]'); if (c && !e.target.closest('button,a')) openPost(c.dataset.open); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('[data-open]')) openPost(e.target.dataset.open); });
document.addEventListener('submit', async e => {
  const f = e.target.closest('[data-cmform]'); if (!f) return; e.preventDefault();
  const body = f.body.value.trim(); if (!body) return; f.querySelector('button').disabled = true;
  const { error } = await sb.from('comments').insert({ post_id: f.dataset.cmform, body, author_name: myName, created_by: me.id });
  if (error) { alert('댓글을 올리지 못했어요.'); f.querySelector('button').disabled = false; return; }
  await loadAll(); openPost(f.dataset.cmform);
});
async function react(postId, kind, value) {
  const id = `${postId}_${me.id}_${kind}`, ex = reactions.find(r => r.id === id);
  if (kind === 'like' && ex) await sb.from('reactions').delete().eq('id', id);
  else await sb.from('reactions').upsert({ id, post_id: postId, user_id: me.id, user_name: myName, kind, value: String(value ?? '') });
  await loadAll(); if (openPostId) openPost(openPostId);
}
const MTABS = [['blood','혈액형'],['allergy','알레르기',1],['conditions','지병·수술',1],['meds','먹는 약'],['doctor','병원·주치의'],['contact','보호자 연락처'],['notice','꼭 알릴 것',1]]; // 가족 정보 항목
const HTABS = [['visits','진료 기록','health'],['history','과거 병력','history'],...MTABS.map(([k,l]) => ['m_' + k, l, 'member']),['insurance','보험','insurance']];
function renderHealth() {
  $('#healthTabs').innerHTML = HTABS.map(([k,l]) => `<button type="button" role="tab" data-htab="${k}" aria-selected="${k===healthTab}">${l}</button>`).join('');
  chips($('#healthFilter'), [['all','모두'], ...members.map(m => [m.id, m.name])], healthM, 'hm');
  const who = id => healthM === 'all' || id === healthM;
  const el = $('#healthList');
  if (healthTab === 'visits') {
    const list = sortByDate(posts.filter(p => p.kind === 'health' && mids(p).some(who)));
    el.innerHTML = list.length ? '<div class="grid">' + list.map(p => `<article class="card">${firstImage(p) ? mediaHtml([firstImage(p)], 'cover') : ''}<div class="body">
      <span><span class="tag h">${esc(whoName(p))}</span></span>
      <h3>${esc(p.hospital)}${p.dept ? ' · ' + esc(p.dept) : ''}</h3>
      <p class="meta">${esc(fmtDate(p.date))}${p.doctorName ? ' · ' + esc(p.doctorName) : ''}${by(p)}</p>${wxHtml(p)}${ninfoHtml(p)}${p.hospital ? `<div>${routeBtn(p.hospital, llOf(p))}</div>` : ''}
      ${p.symptom ? `<div><b>아픈 곳</b> ${esc(p.symptom)}</div>` : ''}
      ${p.content ? `<div><b>진료 내용</b> ${esc(p.content)}</div>` : ''}
      ${p.diagnosis ? `<div><b>진단</b> ${esc(p.diagnosis)}</div>` : ''}
      ${p.treatment ? `<div><b>처방·치료</b> ${esc(p.treatment)}</div>` : ''}
      ${p.next ? `<div><b>다음 진료</b> ${esc(fmtDate(p.next))}</div>` : ''}
      ${p.memo ? `<div class="meta">${esc(p.memo)}</div>` : ''}
      ${(p.media||[]).length > 1 || (p.media||[]).some(m => m.type === 'pdf') ? `<div class="thumbs">${mediaHtml(p.media.filter(m => m !== firstImage(p)))}</div>` : ''}
      ${actions(p)}</div></article>`).join('') + '</div>' : emptyBox('진료 기록이 없어요', '병원에 다녀오면 병원, 날짜, 진료 내용, 진료 의사를 남겨 두세요. 응급 카드에 최근 기록이 자동으로 붙어요.', 'health');
  } else if (healthTab === 'history') {
    const rows = posts.filter(p => p.kind === 'history' && mids(p).some(who)).sort((a,b) => (b.when||'').localeCompare(a.when||''));
    el.innerHTML = rows.length
      ? `<div class="scroll"><table class="hist stack"><thead><tr><th>누구</th><th>언제</th><th>종류</th><th>병명·내용</th><th>병원</th><th>메모</th><th></th></tr></thead><tbody>${rows.map(p => `<tr><td><b>${esc(whoName(p))}</b></td><td>${esc(p.when||'')}</td><td>${esc(p.htype||'')}</td><td><b>${esc(p.title)}</b></td><td>${esc(p.hospital||'')}</td><td>${esc(p.note||'')}</td><td><button type="button" class="ghost small" data-edit="${esc(p.id)}">수정</button> <button type="button" class="ghost small" data-del="${esc(p.id)}">삭제</button></td></tr>`).join('')}</tbody></table></div>`
      : emptyBox('적은 병력이 없어요', '수술, 입원, 큰 병을 적어 두면 응급할 때 도움이 돼요.', 'history');
  } else if (healthTab.startsWith('m_')) {
    const [k, l, alert] = MTABS.find(x => 'm_' + x[0] === healthTab);
    const ms = members.filter(m => who(m.id));
    el.innerHTML = `<div class="mitems">${ms.map(m => `<div class="mitem"><div class="mwho">${emojiOf(m)} <b>${esc(m.name)}</b><span class="meta">${esc(m.relation||'')}</span></div><div class="mval${m[k] && alert ? ' alert' : ''}">${m[k] ? esc(m[k]) : '<span class="meta">아직 안 적었어요</span>'}</div><button type="button" class="ghost small" data-editmember="${esc(m.id)}">${m[k] ? '수정' : '적기'}</button></div>`).join('')}</div>` || emptyBox('가족을 먼저 등록해 주세요', '', '');
  } else {
    const list = posts.filter(p => p.kind === 'insurance' && who(p.member)).sort((a,b) => memberName(a.member).localeCompare(memberName(b.member)));
    el.innerHTML = list.length ? '<div class="grid">' + list.map(p => {
      const claim = safeUrl(p.claimUrl) || insurerUrl(p.company);
      const docs = (p.media||[]);
      return `<article class="card"><div class="body">
      <span><span class="tag h">${esc(memberName(p.member))}</span></span>
      <h3>${esc(p.title)}</h3>
      <p class="meta">${esc(p.company||'')}${p.policyNo ? ' · 증권 ' + esc(p.policyNo) : ''}</p>
      ${p.phone ? `<div><b>전화</b> ${esc(p.phone)}</div>` : ''}
      ${p.memo ? `<div style="white-space:pre-wrap">${esc(p.memo)}</div>` : ''}
      ${docs.length ? `<div class="row">${docs.map((m,i) => `<a class="btn" style="background:var(--soft);color:var(--ink);min-height:40px;font-size:14px" href="${esc(src(m))}" target="_blank" rel="noopener">약관·서류 ${i+1} 열기</a>`).join('')}</div>` : '<p class="meta" style="margin:0">약관을 아직 안 올렸어요.</p>'}
      <div class="row" style="gap:8px">${claimBtn()}${claim ? `<a class="btn ghost" href="${esc(claim)}" target="_blank" rel="noopener">보험사 홈페이지</a>` : ''}</div>
      ${actions(p)}</div></article>`; }).join('') + '</div>' : emptyBox('등록된 보험이 없어요', '건강보험공단이나 가입한 보험의 상품명과 약관을 올려 두면, 아플 때 바로 청구 페이지로 갈 수 있어요.', 'insurance');
  }
}
function renderEmergency() {
  if (!members.length) { $('#emFilter').innerHTML = ''; $('#emCard').innerHTML = `<div class="empty"><h3>가족을 먼저 등록해 주세요</h3><p>이름, 혈액형, 알레르기, 지병, 먹는 약, 보호자 연락처를 적어 두면 응급할 때 바로 보여줄 수 있어요.</p><button type="button" data-addmember="1">가족 추가</button></div>`; return; }
  if (!members.some(m => m.id === emM)) emM = members[0].id;
  chips($('#emFilter'), members.map(m => [m.id, m.name]), emM, 'emf');
  const m = members.find(x => x.id === emM);
  const v = (x, alert) => x ? `<dd class="${alert?'alert':''}">${esc(x)}</dd>` : '<dd class="blank">아직 안 적었어요</dd>';
  const hist = sortByDate(posts.filter(p => p.kind === 'health' && hasM(p, m.id))).slice(0, 5);
  const pastHist = posts.filter(p => p.kind === 'history' && hasM(p, m.id)).sort((a,b) => (b.when||'').localeCompare(a.when||''));
  const ins = posts.filter(p => p.kind === 'insurance' && p.member === m.id);
  $('#emCard').innerHTML = `<div class="ecard" id="ecard">
   <div class="name"><div><h2 style="font-size:clamp(34px,6vw,52px)">${emojiOf(m)} ${esc(m.name)}</h2><p class="meta" style="font-size:17px;margin:6px 0 0">${esc([m.relation, m.birth ? fmtDate(m.birth) + ' 생 (' + age(m.birth) + ')' : ''].filter(Boolean).join(' · '))}</p></div>
    <div class="row"><button type="button" class="red" id="copyEm">텍스트 복사</button><button type="button" class="ghost" id="fullEm">크게 보기</button><button type="button" class="ghost" data-editmember="${esc(m.id)}">수정</button></div></div>
   <p id="copyMsg" class="meta" role="status" style="margin:0"></p>
   <dl>
    <div><dt>혈액형</dt>${v(m.blood)}</div>
    <div><dt>알레르기</dt>${v(m.allergy,1)}</div>
    <div><dt>지병·과거 수술</dt>${v(m.conditions,1)}</div>
    <div><dt>지금 먹는 약</dt>${v(m.meds)}</div>
    <div><dt>다니는 병원·주치의</dt>${v(m.doctor)}</div>
    <div><dt>보호자 연락처</dt>${v(m.contact)}</div>
    <div><dt>의사에게 꼭 알릴 것</dt>${v(m.notice,1)}</div>
   </dl>
   <div class="row" style="gap:8px;margin:4px 0 10px"><button type="button" class="ghost small" data-emgo="visits">진료 기록 보기</button><button type="button" class="ghost small" data-emgo="history">과거 병력 보기</button></div>
   <div class="hist"><h3>가입한 보험</h3>${ins.length ? `<ul class="inslist">${ins.map(p => `<li><span><b>${esc(p.title)}</b> <span class="meta">${esc(p.company||'')}${p.phone ? ' · ' + esc(p.phone) : ''}</span></span><span class="row" style="gap:6px">${(p.media||[]).filter(x => x.type === 'pdf' || x.type === 'image').slice(0,1).map(x => `<a class="btn ghost small" href="${esc(src(x))}" target="_blank" rel="noopener">약관</a>`).join('')}${claimBtn('small')}</span></li>`).join('')}</ul>` : '<p class="meta">아직 등록한 보험이 없어요.</p>'}<button type="button" class="ghost small" data-addfor="insurance:${esc(m.id)}">+ 보험 추가</button></div>
   <div class="note">위급하면 먼저 <b>119</b>에 전화하세요. 이 카드는 가족이 적은 정보라 의료진 확인이 필요해요.</div>
  </div>`;
}
function emText(m) {
  const hist = sortByDate(posts.filter(p => p.kind === 'health' && hasM(p, m.id))).slice(0, 5);
  const L = [['이름', m.name + (m.birth ? ' (' + fmtDate(m.birth) + ' 생, ' + age(m.birth) + ')' : '')], ['혈액형', m.blood], ['알레르기', m.allergy], ['지병·과거 수술', m.conditions], ['지금 먹는 약', m.meds], ['다니는 병원·주치의', m.doctor], ['보호자 연락처', m.contact], ['의사에게 꼭 알릴 것', m.notice]];
  return '[응급 의료 정보]\n' + L.map(([a,b]) => a + ': ' + (b || '-')).join('\n') + (hist.length ? '\n\n[최근 병원 기록]\n' + hist.map(p => '- ' + fmtDate(p.date) + ' ' + (p.hospital||'') + (p.dept ? ' ' + p.dept : '') + (p.doctorName ? ' ' + p.doctorName : '') + (p.diagnosis ? ' / ' + p.diagnosis : '') + (p.treatment ? ' / ' + p.treatment : '')).join('\n') : '')
    + (() => { const h = posts.filter(p => p.kind === 'history' && hasM(p, m.id)); return h.length ? '\n\n[과거 병력]\n' + h.map(p => '- ' + (p.when||'') + ' ' + (p.htype||'') + ' ' + p.title).join('\n') : ''; })();
}
function rateBox(p) {
  const rs = ratings.filter(r => r.post_id === p.id);
  const avg = rs.length ? (rs.reduce((a,r) => a + r.stars, 0) / rs.length) : 0;
  const mine = (rs.find(r => r.rater_id === me.id) || {}).stars || 0;
  return `<div class="rate"><div class="row" style="justify-content:space-between"><b>가족 별점 ${rs.length ? avg.toFixed(1) : '-'}</b><span class="who">${rs.length}명 참여</span></div>
    ${rs.length ? `<div class="who">${rs.map(r => esc(r.rater_name||'가족') + ' ' + '★'.repeat(r.stars)).join(' · ')}</div>` : ''}
    <div class="mine" role="group" aria-label="내 별점">${[1,2,3,4,5].map(n => `<button type="button" class="${n<=mine?'on':''}" data-rate="${esc(p.id)}:${n}" aria-label="별 ${n}개">★</button>`).join('')}<span class="who">${mine ? '내 별점 ' + mine : '눌러서 별점 주기'}</span></div></div>`;
}
function renderPlaces() {
  chips($('#placeFilter'), [['all','모두'], ...PLACE_TYPES.map(t => [t,t])], placeT, 'pt');
  const list = sortByDate(posts.filter(p => p.kind === 'place' && (placeT === 'all' || p.ptype === placeT)));
  $('#placeList').innerHTML = list.length ? list.map(p => `<article class="card">${firstImage(p) ? mediaHtml([firstImage(p)], 'cover') : ''}<div class="body">
    <div class="row" style="justify-content:space-between"><span class="tag">${esc(p.ptype || '장소')}</span>${p.author ? `<span class="by">추천 ${esc(p.author)}</span>` : ''}</div>
    <h3><a href="${esc(naverMap(p))}" target="_blank" rel="noopener" style="color:inherit">${esc(p.title)}</a></h3>
    <p class="meta">${esc(p.area||'')}${p.date ? ' · ' + esc(fmtDate(p.date)) + ' 다녀옴' : ''}</p>${wxHtml(p)}${ninfoHtml(p)}
    ${p.desc ? `<div>${esc(p.desc)}</div>` : ''}
    <div class="row nrow"><a class="naver" href="${esc(naverMap(p))}" target="_blank" rel="noopener">N 네이버지도에서 보기</a>${routeBtn(p.title, llOf(p))}</div>
    ${rateBox(p)}
    ${(p.media||[]).length > 1 ? `<div class="thumbs">${mediaHtml(p.media.filter(m => m !== firstImage(p)))}</div>` : ''}${actions(p)}</div></article>`).join('') : emptyBox('추천 장소가 없어요', '맛있게 먹은 집, 좋았던 여행지를 가족에게 알려 주세요.', 'place');
}

// 사진과 글 배치: 뉴스레터형(사진 옆에 글, 좌우 번갈아) / 블로그형(사진 아래 글)
function storyHtml(p) {
  const media = (p.media || []).filter(m => m.type !== 'pdf');
  const parts = String(p.desc || '').split(/\n\s*\n|\n(?=---)|(?<=^---\S*)\n/m).map(s => s.trim()).filter(Boolean);
  if (!media.length) return parts.length ? `<div class="story">${parts.map(s => isDiv(s) ? DIV_HTML[s] : `<p class="st-text">${esc(s)}</p>`).join('')}</div>` : '';
  const paras = parts;
  const nl = (p.layout || '뉴스레터') === '뉴스레터';
  let h = '';
  let mi = 0, ti = 0, row = 0;
  while (mi < media.length || ti < paras.length) {
    if (ti < paras.length && isDiv(paras[ti])) { h += DIV_HTML[paras[ti].trim()]; ti++; continue; }
    const m = media[mi++], t = paras[ti++], i = row++;
    if (m && t) h += `<figure class="st ${nl ? 'nl' + (i % 2 ? ' rev' : '') : 'bl'}">${mediaHtml([m])}<p>${esc(t)}</p></figure>`;
    else if (m) h += `<figure class="st only">${mediaHtml([m])}</figure>`;
    else h += `<p class="st-text">${esc(t)}</p>`;
  }
  return `<div class="story">${h}</div>`;
}
function renderDiary() {
  const list = sortByDate(posts.filter(p => p.kind === 'diary' || p.kind === 'photo'));
  $('#diaryList').innerHTML = list.length ? list.map(p => `<article class="card"><div class="body">
    <span class="row" style="gap:6px"><span class="tag">${esc(fmtDate(p.date) || '날짜 없음')}</span>${wxHtml(p)}</span><h3>${esc(p.title)}</h3>
    ${p.where ? `<p class="meta">${esc(p.where)}</p>` : ''}<p class="meta">${esc(KIND[p.kind])}${by(p)}</p>
    ${storyHtml(p)}${actions(p)}</div></article>`).join('') : emptyBox('기록이 없어요', '오늘 가족과 뭘 했는지 남겨 보세요.', 'diary');
}
function renderFamily() {
  $('#memberList').innerHTML = members.length ? members.map(m => `<article class="card"><div class="body">
    <h3>${emojiOf(m)} ${esc(m.name)}</h3><p class="meta">${esc([m.relation, m.blood ? '혈액형 ' + m.blood : '', age(m.birth)].filter(Boolean).join(' · '))}</p>
    ${m.allergy ? `<div><b>알레르기</b> ${esc(m.allergy)}</div>` : ''}
    <div class="row" style="margin-top:auto;padding-top:8px"><button type="button" class="red small" data-em="${esc(m.id)}">응급 카드</button><button type="button" class="ghost small" data-editmember="${esc(m.id)}">수정</button><button type="button" class="ghost small" data-delmember="${esc(m.id)}">삭제</button></div></div></article>`).join('')
    : `<div class="empty"><h3>등록된 가족이 없어요</h3><p>가족 한 명씩 이름과 건강 정보를 적어 주세요.</p><button type="button" data-addmember="1">가족 추가</button></div>`;
}
const R = {map:renderMap, home:renderHome, album:renderAlbum, health:renderHealth, emergency:renderEmergency, places:renderPlaces, diary:renderDiary, family:renderFamily};
function render() {
  if (!me) return;
  for (const k in R) $('#v-' + k).hidden = k !== route;
  document.querySelectorAll('#nav a').forEach(a => a.getAttribute('href') === '#' + (route === 'emergency' ? 'health' : route) ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'));
  R[route]();
}
function go() { const h = location.hash.slice(1); route = R[h] ? h : 'home'; render(); }
addEventListener('hashchange', go);

// ---------- 글쓰기 폼 ----------
function fieldHtml(f, val) {
  const id = 'f_' + f.k, req = f.req ? ' required' : '', r = f.req ? ' *' : '';
  if (f.t === 'files') return `<label for="${id}">${f.l} <small>(사진 ${MAX_FILES}장, 동영상 ${MAX_VIDEO_MB}MB까지)</small><input id="${id}" type="file" multiple accept="${f.accept}"></label><div id="keep" class="thumbs"></div><div id="pend" class="thumbs pend"></div><p class="meta" id="pendHint" style="margin:0" hidden>사진·영상 아래 "편집"을 누르면 자르기, 필터, 글자, 스티커, 자막 등을 넣을 수 있어요.</p><div id="prog" class="prog"></div>`;
  if (f.t === 'area' && f.k === 'desc' && curKind === 'diary') return `<label for="${id}">${f.l}${r}</label><div class="divbar"><span>구분선 넣기</span>${DIVIDERS.map(([k, l]) => `<button type="button" class="ghost small" data-divider="${k}">${l}</button>`).join('')}</div><textarea id="${id}" rows="7" placeholder="${esc(f.ph||'')}"${req}>${esc(val)}</textarea>`;
  if (f.t === 'area') return `<label for="${id}">${f.l}${r}<textarea id="${id}" placeholder="${esc(f.ph||'')}"${req}>${esc(val)}</textarea></label>`;
  if (f.t === 'select' && f.add) { // 목록에 없는 항목은 '＋ 항목 추가'로 직접 넣기 (가족이 넣은 이름도 목록에 모임)
    const extra = [...new Set([...posts.filter(p => p.kind === f.add).map(p => p[f.k]), val].filter(o => o && !f.opts.includes(o)))];
    const opts = [...f.opts.filter(o => o !== '기타'), ...extra, ...(f.opts.includes('기타') ? ['기타'] : [])];
    return `<label for="${id}">${f.l}${r}</label><div class="addsel"><select id="${id}">${opts.map(o => `<option value="${esc(o)}"${o===val?' selected':''}>${esc(o||'선택 안 함')}</option>`).join('')}</select><button type="button" class="ghost small" data-addopt="${id}">＋ 항목 추가</button></div><div class="addopt" id="${id}_add" hidden><input type="text" maxlength="30" placeholder="추가할 이름 (예: 우체국보험)" aria-label="추가할 항목 이름"><button type="button" class="small" data-addok="${id}">추가</button></div>`;
  }
  if (f.t === 'select') return `<label for="${id}">${f.l}${r}<select id="${id}">${f.opts.map(o => `<option value="${esc(o)}"${o===val?' selected':''}>${esc(o||'선택 안 함')}</option>`).join('')}</select></label>`;
  if (f.t === 'member' && f.multi) { const on = String(val || '').split(',').filter(Boolean);
    return `<label>${f.l}${r}</label><div class="whopick" role="group" aria-label="${esc(f.l)}">${members.map(m => `<button type="button" class="${on.includes(m.id) ? 'on' : ''}" aria-pressed="${on.includes(m.id)}" data-whopick="${esc(m.id)}" data-for="${id}">${esc(m.name)}</button>`).join('')}${members.length > 1 ? `<button type="button" class="ghost" data-whoall="${id}">모두</button>` : ''}</div><input type="hidden" id="${id}" value="${esc(on.join(','))}">${members.length ? '' : '<p class="err">먼저 "가족" 메뉴에서 가족을 등록해 주세요.</p>'}`; }
  if (f.t === 'member') return `<label for="${id}">${f.l}${r}<select id="${id}"${req}><option value="">가족 선택</option>${members.map(m => `<option value="${esc(m.id)}"${m.id===val?' selected':''}>${esc(m.name)}</option>`).join('')}</select></label>${members.length ? '' : '<p class="err">먼저 "가족" 메뉴에서 가족을 등록해 주세요.</p>'}`;
  if (f.t === 'layout') { const v = val || '뉴스레터'; return `<fieldset class="lay"><legend>${f.l} <small>(빈 줄로 문단을 나누면 사진마다 한 문단씩 붙어요)</small></legend><input type="hidden" id="${id}" value="${esc(v)}">
    <button type="button" data-lay="뉴스레터" aria-pressed="${v === '뉴스레터'}"><span class="lp nl"><i></i><b></b><b></b><i></i></span>뉴스레터형<small>사진 옆에 글</small></button>
    <button type="button" data-lay="블로그" aria-pressed="${v === '블로그'}"><span class="lp bl"><i></i><b></b><i></i><b></b></span>블로그형<small>사진 아래 글</small></button></fieldset>`; }
  if (f.t === 'geo') return `<div class="geo"><span>${f.l}</span><input type="hidden" id="${id}" value="${esc(val)}"><b id="geoTxt">${val ? '📍 저장됨' : '아직 없음'}</b><button type="button" class="ghost small" data-geonow="1">지금 위치 넣기</button>${val ? '<button type="button" class="ghost small" data-geoclear="1">빼기</button>' : ''}</div>`;
  if (f.t === 'birth') return `<label for="${id}">${f.l}${r}<input id="${id}" type="text" inputmode="numeric" autocomplete="bday" maxlength="10" placeholder="${esc(f.ph||'')}" value="${esc(String(val||'').replace(/-/g,''))}"${req}></label>`;
  const type = f.t === 'date' ? 'date' : f.t === 'url' ? 'url' : 'text';
  if (f.naver) return `<label for="${id}">${f.l}${r}</label><div class="nsearch"><input id="${id}" type="text" value="${esc(val)}" placeholder="${esc(f.ph||'')}"${req}><button type="button" class="nbtn" data-nsearch="${f.k}">N 네이버에서 찾기</button></div><div class="nres" id="nres"></div><input type="hidden" id="f_ninfo" value="${esc(JSON.stringify(curNinfo || {}))}">`;
  return `<label for="${id}">${f.l}${r}<input id="${id}" type="${type}" value="${esc(val)}" placeholder="${esc(f.ph||'')}"${req}></label>`;
}

// ---- 구분선 ----
const DIVIDERS = [['---', '── 줄 ──'], ['---꽃', '✿ 꽃'], ['---하트', '♡ 하트'], ['---점', '· · ·'], ['---물결', '〰 물결'], ['---별', '✦ 별']];
const DIV_HTML = { '---': '<hr class="dv line">', '---꽃': '<div class="dv deco">✿ ❀ ✿</div>', '---하트': '<div class="dv deco">♡ ♡ ♡</div>', '---점': '<div class="dv deco dots">· · · · ·</div>', '---물결': '<div class="dv wave"></div>', '---별': '<div class="dv deco">✦ ✧ ✦</div>' };
const isDiv = s => Object.prototype.hasOwnProperty.call(DIV_HTML, s.trim());
// ---- 고른 파일 미리보기 + 편집 ----
function drawPend() {
  const el = $('#pend'); if (!el) return;
  el.innerHTML = pendingFiles.map((f, i) => { const u = f._u || (f._u = URL.createObjectURL(f)), img = f.type.startsWith('image/'), vid = f.type.startsWith('video/');
    return `<div class="pf">${img ? `<img src="${u}" alt="">` : vid ? `<video src="${u}" muted playsinline preload="metadata"></video><span class="pfv">영상</span>` : `<div class="ph">PDF</div>`}
      <div class="pfb">${img || vid ? `<button type="button" class="small" data-pedit="${i}">편집</button>` : ''}<button type="button" class="small ghost" data-pdel="${i}" aria-label="빼기">빼기</button></div></div>`; }).join('');
  const h = $('#pendHint'); if (h) h.hidden = !pendingFiles.some(f => /^(image|video)\//.test(f.type));
}
let prefillDate = '', prefill = {}, curNinfo = null;
function drawFields(data) {
  const d = {...(data||{})};
  if (d.members?.length) d.member = d.members.join(',');
  if (!data && curKind !== 'member') { d.date = prefillDate || today(); prefillDate = ''; Object.assign(d, prefill); prefill = {}; }
  pendingFiles = []; curNinfo = d.ninfo || null;
  $('#fields').innerHTML = F[curKind].map(f => fieldHtml(f, d[f.k] ?? '')).join('');
  drawKeep();
}
function drawKeep() {
  const k = $('#keep'); if (!k) return;
  k.innerHTML = keepMedia.map((m,i) => `<div style="position:relative">${m.type==='image'?`<img src="${esc(src(m))}" alt="">`:`<div class="ph" style="aspect-ratio:1;display:grid;place-items:center;background:var(--line)">${m.type==='video'?'영상':'PDF'}</div>`}<button type="button" class="small red" data-unkeep="${i}" style="position:absolute;top:4px;right:4px;min-height:32px;padding:2px 8px" aria-label="파일 빼기">빼기</button></div>`).join('');
}
function openForm(kind, item) {
  curKind = kind; editing = item || null; keepMedia = item?.media ? [...item.media] : [];
  $('#formErr').textContent = '';
  const isMember = kind === 'member';
  $('#dlgTitle').textContent = isMember ? (item ? '가족 정보 수정' : '가족 추가') : (item ? '글 수정' : '올리기');
  $('#kindPick').hidden = isMember || !!item;
  $('#kindPick').innerHTML = `<button type="button" data-write="1" class="kw">✏️ 글쓰기</button>` + FORM_KINDS.map(k => [k, KIND[k]]).map(([k,l]) => `<button type="button" data-kind="${k}" aria-pressed="${k===kind}">${l}</button>`).join('');
  drawFields(item);
  $('#saveBtn').disabled = false; $('#saveBtn').textContent = '저장';
  $('#dlg').showModal();
}
const closeForm = () => $('#dlg').close();
$('#dlgClose').addEventListener('click', closeForm); $('#dlgCancel').addEventListener('click', closeForm);
$('#kindPick').addEventListener('click', e => { const b = e.target.closest('[data-kind]'); if (!b) return; curKind = b.dataset.kind; document.querySelectorAll('#kindPick button').forEach(x => x.setAttribute('aria-pressed', x === b)); drawFields(null); });
$('#fields').addEventListener('click', e => { const b = e.target.closest('[data-unkeep]'); if (b) { keepMedia.splice(+b.dataset.unkeep, 1); drawKeep(); } });
$('#fields').addEventListener('change', e => { if (e.target.id !== 'f_files') return; pendingFiles.push(...e.target.files); e.target.value = ''; drawPend(); });
$('#fields').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.pdel != null) { pendingFiles.splice(+d.pdel, 1); drawPend(); }
  if (d.pedit != null) {
    const i = +d.pedit, f = pendingFiles[i]; if (!window.FamilyEditor) return;
    if (f.type.startsWith('image/')) { const nf = await FamilyEditor.photo(f); if (nf) pendingFiles[i] = nf; }
    else { const r = await FamilyEditor.video(f); if (r.file) pendingFiles[i] = r.file; if (r.frames?.length) pendingFiles.splice(i + 1, 0, ...r.frames); }
    drawPend();
  }
  if (d.divider) { const ta = $('#f_desc'); if (!ta) return; const p = ta.selectionStart ?? ta.value.length, ins = '\n\n' + d.divider + '\n\n';
    ta.value = (ta.value.slice(0, p).replace(/\s+$/, '') + ins + ta.value.slice(p).replace(/^\s+/, '')).replace(/^\s+/, ''); ta.focus(); const q = ta.value.indexOf(d.divider, Math.max(0, p - 3)) + d.divider.length + 2; ta.setSelectionRange(q, q); }
});

async function uploadFile(f) {
  const ext = (f.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${me.id}/${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;
  const { error } = await sb.storage.from('media').upload(path, f, { contentType: f.type || undefined, upsert: false });
  if (error) throw error;
  const type = f.type.startsWith('video') ? 'video' : f.type === 'application/pdf' ? 'pdf' : 'image';
  return { path, type };
}

$('#form').addEventListener('submit', async e => {
  e.preventDefault();
  const out = {}; let miss = '';
  for (const f of F[curKind]) { if (f.t === 'files') continue; const v = ($('#f_' + f.k)?.value || '').trim(); if (f.req && !v && !miss) miss = f.l; out[f.k] = f.t === 'birth' ? toBirth(v) : v; if (out[f.k] === null) { $('#formErr').textContent = '생년월일은 19500320처럼 숫자 8자리로 적어 주세요.'; return; } }
  if (miss) { $('#formErr').textContent = miss + '을(를) 입력해 주세요.'; return; }
  if (out.link && !safeUrl(out.link)) { $('#formErr').textContent = '링크는 https:// 로 시작해야 해요.'; return; }
  const btn = $('#saveBtn'); btn.disabled = true; btn.textContent = '저장 중…'; $('#formErr').textContent = '';
  try {
    if (curKind === 'member') {
      const row = {name: out.name, relation: out.relation, birth: out.birth || null, blood: out.blood, allergy: out.allergy, conditions: out.conditions, meds: out.meds, doctor: out.doctor, contact: out.contact, notice: out.notice};
      const q = editing ? sb.from('members').update(row).eq('id', editing.id) : sb.from('members').insert({...row, created_by: me.id, sort_order: Math.max(0, ...members.map(x => x.sort_order || 0)) + 10});
      const { error } = await q; if (error) throw error;
    } else {
      const media = [...keepMedia];
      const files = [...pendingFiles];
      const imgs = files.filter(f => !f.type.startsWith('video/'));
      if (imgs.length > MAX_FILES) throw { message: `사진은 한 번에 ${MAX_FILES}장까지 올릴 수 있어요. 지금 ${imgs.length}장을 골랐어요.` };
      for (const f of files) {
        const isVideo = f.type.startsWith('video/'), lim = isVideo ? MAX_VIDEO_MB : MAX_MB;
        if (f.size > lim * 1024 * 1024) throw { message: isVideo
          ? `"${f.name}" 동영상이 ${lim}MB보다 커요. 500MB까지 큰 동영상은 아래 '사진' 메뉴의 구글 드라이브에 올려 주세요.`
          : `"${f.name}" 파일이 ${lim}MB보다 커서 올릴 수 없어요.` };
      }
      for (let i = 0; i < files.length; i++) { $('#prog').textContent = `파일 올리는 중 ${i+1}/${files.length}: ${files[i].name}`; media.push(await uploadFile(files[i])); }
      const ni = $('#f_ninfo'); if (ni) { try { const v = JSON.parse(ni.value || '{}'); if (v && v.name) out.ninfo = v; } catch (err) {} }
      const { title = '', member = '', ...rest } = out; let date = out.date || ''; delete rest.date;
      const ids = String(member).split(',').filter(Boolean); delete rest.members; if (ids.length > 1) rest.members = ids;
      if (!date && !editing && ['notice','history','insurance'].includes(curKind)) date = today();
      if (WX_KINDS.includes(curKind) && date) {
        const locKey = rest.geo || rest.area || rest.where || '';
        if (editing && editing.weather && editing.date === date && (editing.geo || editing.area || editing.where || '') === locKey) rest.weather = editing.weather;
        else { $('#prog') && ($('#prog').textContent = '그날 날씨 찾는 중…'); const w = await fetchWeather(date, rest); if (w) rest.weather = w; }
      }
      const row = { kind: curKind, title, date: date || null, member_id: ids[0] || null, data: rest, media };
      const removed = editing ? (editing.media||[]).filter(m => !media.some(x => x.path === m.path)).map(m => m.path) : [];
      const q = editing ? sb.from('posts').update({...row, edited_at: new Date().toISOString()}).eq('id', editing.id) : sb.from('posts').insert({...row, created_by: me.id, author_name: myName});
      const { error } = await q; if (error) throw error;
      if (removed.length) await sb.storage.from('media').remove(removed);
    }
    const wasNew = !editing, k = curKind;
    closeForm();
    await loadAll();
    if (wasNew && k !== 'member') { const to = {photo:'album', health:'health', place:'places', diary:'diary'}[k]; if (location.hash !== '#' + to) location.hash = to; }
  } catch (err) {
    $('#formErr').textContent = err?.message ? '저장하지 못했어요: ' + err.message : '저장하지 못했어요. 잠시 후 다시 해 주세요.';
    btn.disabled = false; btn.textContent = '저장';
  }
});

// ---------- 캘린더: 년·월 고르기, 날짜에 바로 적기 ----------
document.addEventListener('change', e => { if (e.target.id === 'calYs' || e.target.id === 'calMs') { calY = +$('#calYs').value; calM = +$('#calMs').value; const last = new Date(calY, calM + 1, 0).getDate(); calSel = ymd(calY, calM, Math.min(+calSel.slice(8), last)); renderCalendar(); } });
document.addEventListener('submit', async e => {
  if (e.target.id !== 'calQuick') return; e.preventDefault();
  const f = e.target, msg = $('#calQmsg'), title = f.t.value.trim(), where = f.w.value.trim(), geo = f.g.value; if (!title) return;
  const btn = f.querySelector('[type=submit]'); btn.disabled = true; msg.textContent = '저장하는 중…';
  try {
    const data = { ...(where ? { where } : {}), ...(geo ? { geo } : {}) };
    const w = await fetchWeather(f.dataset.day, data).catch(() => null); if (w) data.weather = w;
    const { error } = await sb.from('posts').insert({ kind: 'event', title, date: f.dataset.day, member_id: null, data, media: [], created_by: me.id, author_name: myName });
    if (error) throw error;
    calSel = f.dataset.day; await loadAll();
  } catch (err) { msg.textContent = '저장하지 못했어요: ' + (err.message || err); btn.disabled = false; }
});

// ---------- 버튼 클릭 ----------
let delArm = null;
document.addEventListener('click', async e => {
  const t = e.target.closest('button,img,video'); if (!t) return;
  const d = t.dataset;
  if (t.id === 'addBtn') { if (route === 'album' || route === 'home') return writePost(null); return openForm(route === 'health' ? ((HTABS.find(x => x[0] === healthTab) || HTABS[0])[2].replace('member', 'health')) : route === 'places' ? 'place' : 'diary'); }
  if (t.id === 'openEm') { location.hash = 'emergency'; return; }
  if (t.id === 'addMember' || d.addmember) return openForm('member');
  if (d.cal) { calM += +d.cal; if (calM < 0) { calM = 11; calY--; } if (calM > 11) { calM = 0; calY++; } return renderCalendar(); }
  if (d.day && t.tagName === 'BUTTON') { calSel = d.day; renderCalendar(); setTimeout(() => $('#calQuick input[name=t]')?.focus({ preventScroll: true }), 30); $('#calQuick')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
  if (d.caltoday) { const n = new Date(); calY = n.getFullYear(); calM = n.getMonth(); calSel = today(); return renderCalendar(); }
  if (d.whopick) { t.classList.toggle('on'); t.setAttribute('aria-pressed', t.classList.contains('on')); const g = t.parentElement; $('#' + d.for).value = [...g.querySelectorAll('[data-whopick].on')].map(x => x.dataset.whopick).join(','); return; }
  if (d.whoall) { const g = t.parentElement, all = [...g.querySelectorAll('[data-whopick]')], turn = all.some(x => !x.classList.contains('on')); all.forEach(x => { x.classList.toggle('on', turn); x.setAttribute('aria-pressed', turn); }); $('#' + d.whoall).value = turn ? all.map(x => x.dataset.whopick).join(',') : ''; return; }
  if (d.emgo) { healthTab = d.emgo; healthM = emM; location.hash = 'health'; renderHealth(); return; }
  if (d.addopt) { const b = $('#' + d.addopt + '_add'); b.hidden = !b.hidden; if (!b.hidden) b.querySelector('input').focus(); return; }
  if (d.addok) { const b = $('#' + d.addok + '_add'), inp = b.querySelector('input'), v = inp.value.trim(), sel = $('#' + d.addok); if (!v) return inp.focus();
    let o = [...sel.options].find(x => x.value === v); if (!o) { o = new Option(v, v); const etc = [...sel.options].find(x => x.value === '기타'); sel.insertBefore(o, etc || null); }
    sel.value = v; inp.value = ''; b.hidden = true; return; }
  if (d.openpost) return openPost(d.openpost);
  if (d.route) { try { goRoute(JSON.parse(d.route)); } catch (err) {} return; }
  if (d.calgps) { const f = $('#calQuick'), msg = $('#calQmsg'); msg.textContent = '위치 찾는 중…'; try { f.g.value = await getGPS(); msg.textContent = '📍 지금 위치를 넣었어요'; if (!f.w.value) f.w.value = '체크한 위치'; } catch (err) { msg.textContent = err.message; } return; }
  if (d.lay && $('#f_layout')) { $('#f_layout').value = d.lay; t.parentElement.querySelectorAll('[data-lay]').forEach(x => x.setAttribute('aria-pressed', x === t)); return; }
  if (d.nsearch) return doNaverSearch(d.nsearch);
  if (d.npick != null) return pickNaver(+d.npick);
  if (t.id === 'naverAll') return refreshNaverAll(t);
  if (t.id === 'writeBtn' || d.write) { if ($('#dlg').open) $('#dlg').close(); return writePost(null); }
  if (d.atab) { albumTab = d.atab; return renderAlbum(); }
  if (d.bf) { boardF = d.bf; return renderAlbum(); }
  if (d.pv === 'close') { openPostId = null; return $('#postDlg').close(); }
  if (d.pv === 'edit') { const p = posts.find(x => x.id === openPostId); $('#postDlg').close(); openPostId = null; return writePost(p); }
  if (d.like) return react(d.like, 'like');
  if (d.vote) return react(openPostId, 'vote:' + d.vote, d.vi);
  if (d.delcm) { await sb.from('comments').delete().eq('id', d.delcm); await loadAll(); return openPostId && openPost(openPostId); }
  if (d.mcat) { mapCat = d.mcat; return renderMap(); }
  if (d.mapgo) return mapFocus(d.mapgo);
  if (t.id === 'checkHere') return checkHere(t);
  if (d.checkas) { const geo = $('#checkDlg').dataset.geo; $('#checkDlg').close(); if (d.checkas === 'cancel') return;
    if (d.checkas === '맛집' || d.checkas === '볼거리') { prefill = { geo, ptype: d.checkas }; return openForm('place'); }
    if (d.checkas === '병원') { prefill = { geo }; return openForm('health'); }
    prefill = { geo, ctype: '기타' }; return openForm('checkin'); }
  if (d.geonow) { const b = t; b.disabled = true; b.textContent = '찾는 중…'; try { $('#f_geo').value = await getGPS(); $('#geoTxt').textContent = '📍 지금 위치 저장됨'; } catch (err) { $('#formErr').textContent = err.message; } b.disabled = false; b.textContent = '지금 위치 넣기'; return; }
  if (d.geoclear) { $('#f_geo').value = ''; $('#geoTxt').textContent = '아직 없음'; t.remove(); return; }
  if (d.addevent) { prefillDate = d.addevent; return openForm('event'); }
  if (d.add) return openForm(d.add === 'photo' ? 'diary' : d.add);
  if (d.edit) { const p = posts.find(x => x.id === d.edit); return p.kind === 'post' ? writePost(p) : openForm(p.kind, p); }
  if (d.editmember) return openForm('member', members.find(m => m.id === d.editmember));
  if (d.del || d.delmember) {
    const key = d.del || d.delmember;
    if (delArm !== key) { delArm = key; t.textContent = '한 번 더 누르면 삭제'; t.classList.add('red'); return; }
    delArm = null; t.disabled = true;
    if (d.del) {
      const p = posts.find(x => x.id === key);
      const { error } = await sb.from('posts').delete().eq('id', key);
      if (error) { status('삭제하지 못했어요: ' + error.message); t.disabled = false; return; }
      const paths = (p?.media||[]).map(m => m.path); if (paths.length) await sb.storage.from('media').remove(paths);
    } else {
      const { error } = await sb.from('members').delete().eq('id', key);
      if (error) { status('삭제하지 못했어요: ' + error.message); t.disabled = false; return; }
    }
    return loadAll();
  }
  if (d.hm) { healthM = d.hm; return renderHealth(); }
  if (d.htab) { healthTab = d.htab; return renderHealth(); }
  if (t.id === 'healthAdd') { let k = (HTABS.find(x => x[0] === healthTab) || HTABS[0])[2]; if (k === 'member') { const m = members.find(x => x.id === healthM); if (m) return openForm('member', m); k = 'health'; } if (healthM !== 'all') prefill = { member: healthM }; openForm(k); const sel = $('#f_member'); if (sel && sel.tagName === 'SELECT' && healthM !== 'all') sel.value = healthM; return; }
  if (d.addfor) { const [k, mid] = d.addfor.split(':'); openForm(k); const sel = $('#f_member'); if (sel) sel.value = mid; return; }
  if (d.rate) {
    const [pid, n] = d.rate.split(':'); const stars = Number(n);
    const { error } = await sb.from('ratings').upsert({ id: pid + '_' + me.id, post_id: pid, rater_id: me.id, rater_name: myName, stars });
    if (error) { status('별점을 저장하지 못했어요: ' + error.message); return; }
    return loadAll();
  }
  if (d.pt) { placeT = d.pt; return renderPlaces(); }
  if (d.emf) { emM = d.emf; return renderEmergency(); }
  if (d.em) { emM = d.em; if (location.hash === '#emergency') renderEmergency(); else location.hash = 'emergency'; return; }
  if (t.id === 'copyEm') { const m = members.find(x => x.id === emM); try { await navigator.clipboard.writeText(emText(m)); $('#copyMsg').textContent = '복사했어요. 문자나 카톡에 붙여 넣으세요.'; } catch { $('#copyMsg').textContent = '복사가 막혔어요. 화면을 직접 보여주세요.'; } return; }
  if (t.id === 'fullEm') { try { await $('#ecard').requestFullscreen(); } catch {} return; }
  if (d.v && !t.closest('dialog#viewer')) return openViewer(d.v);
});

// ---------- 크게 보기 ----------
let vList = [], vIdx = 0;
function openViewer(path) {
  vList = []; for (const p of sortByDate(posts)) for (const m of p.media||[]) if (m.type !== 'pdf') vList.push(m);
  vIdx = Math.max(0, vList.findIndex(m => m.path === path)); showV(); $('#viewer').showModal();
}
function showV() { const m = vList[vIdx]; if (!m) return; $('#vbox').innerHTML = m.type === 'video' ? `<video src="${esc(src(m))}" controls autoplay playsinline></video>` : `<img src="${esc(src(m))}" alt="">`; }
$('#vClose').addEventListener('click', () => $('#viewer').close());
$('#vPrev').addEventListener('click', () => { vIdx = (vIdx - 1 + vList.length) % vList.length; showV(); });
$('#vNext').addEventListener('click', () => { vIdx = (vIdx + 1) % vList.length; showV(); });
$('#viewer').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') $('#vPrev').click(); if (e.key === 'ArrowRight') $('#vNext').click(); });
$('#viewer').addEventListener('close', () => { $('#vbox').innerHTML = ''; });

// ---------- 데이터 ----------
async function signUrls() {
  const need = [...new Set(posts.flatMap(p => (p.media||[]).map(m => m.path)))].filter(p => !urls[p]);
  for (let i = 0; i < need.length; i += 100) {
    const { data } = await sb.storage.from('media').createSignedUrls(need.slice(i, i + 100), 60 * 60 * 6);
    for (const r of data || []) if (r.signedUrl) urls[r.path] = r.signedUrl;
  }
}
async function loadAll() {
  const [m, p, r, cm, rx] = await Promise.all([
    sb.from('members').select('*').order('sort_order', { ascending: true, nullsFirst: false }).order('created_at', { ascending: true }),
    sb.from('posts').select('*').order('created_at', { ascending: false }).limit(1000),
    sb.from('ratings').select('*'),
    sb.from('comments').select('*').order('created_at', { ascending: true }),
    sb.from('reactions').select('*')
  ]);
  if (m.error || p.error) { status('불러오지 못했어요: ' + (m.error || p.error).message); return; }
  status('');
  members = m.data.slice().sort((a,b) => (a.sort_order ?? 1e9) - (b.sort_order ?? 1e9) || (a.created_at||'').localeCompare(b.created_at||'')); posts = p.data.map(fromRow).filter(x => KIND[x.kind]); ratings = r.error ? [] : r.data; comments = cm?.error ? [] : (cm?.data || []); reactions = rx?.error ? [] : (rx?.data || []);
  await signUrls();
  render();
}
let channel = null, reloadT = null;
function subscribe() {
  if (channel) return;
  const later = () => { clearTimeout(reloadT); reloadT = setTimeout(loadAll, 400); };
  channel = sb.channel('family').on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, later)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, later)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ratings' }, later)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, later)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reactions' }, later).subscribe();
}

const greetTime = () => { const h = new Date().getHours(); return h < 11 ? '아침' : h < 17 ? '오후' : '저녁'; };
const ME_KEY = 'familyHome.me';
const remember = id => { try { localStorage.setItem(ME_KEY, id); } catch {} };
const recalled = () => { try { return localStorage.getItem(ME_KEY) || ''; } catch { return ''; } };
let myMember = '';
function setMe(id) {
  myMember = id; remember(id);
  const m = members.find(x => x.id === id);
  myName = m ? m.name : '';
  $('#greet').textContent = myName ? `좋은 ${greetTime()}이에요, ${myName.slice(-2)}님` : '반가워요';
  $('#switchMe').hidden = !myName;
}
function showScreen(which) { // 'who' | 'app'
  const app = which === 'app';
  $('#login').hidden = app; $('#app').hidden = !app; $('#nav').hidden = !app;
  if (!app) $('#whoList').innerHTML = members.filter(m => !isPet(m)).map(m => `<button type="button" data-pick="${esc(m.id)}">${emojiOf(m)} ${esc(m.name)}<small>${esc(m.relation||'')}</small></button>`).join('') || '<p class="meta">등록된 가족이 없어요.</p>';
}
$('#whoList').addEventListener('click', e => {
  const b = e.target.closest('[data-pick]'); if (!b) return;
  setMe(b.dataset.pick); showScreen('app'); go();
});
$('#switchMe').addEventListener('click', () => showScreen('who'));

// 이메일 없이: 휴대폰마다 익명 로그인 세션을 유지하고, 처음 한 번 고른 사람을 이 휴대폰에 기억
(async () => {
  let { data: { session } } = await sb.auth.getSession();
  if (!session) {
    const r = await sb.auth.signInAnonymously();
    if (r.error) { status('접속하지 못했어요. 인터넷 연결을 확인해 주세요. (' + r.error.message + ')'); $('#app').hidden = false; return; }
    session = r.data.session;
  }
  me = session.user;
  await loadAll(); subscribe();
  const saved = recalled();
  if (!members.some(m => m.id === saved)) { showScreen('who'); return; }
  setMe(saved); showScreen('app'); go();
})();
}
