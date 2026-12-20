// 네이버 지역 검색(Search API)으로 가게·병원·미용실 정보를 찾아 주는 함수
// 비밀키는 Supabase 비밀값(NAVER_CLIENT_ID, NAVER_CLIENT_SECRET)에만 두고, 브라우저에는 절대 보내지 않아요.
// 배포: supabase functions deploy naver-local
// 비밀값: supabase secrets set NAVER_CLIENT_ID=... NAVER_CLIENT_SECRET=...
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const strip = (s: string) => String(s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    // 로그인(익명 포함)한 사람만 쓰게: Supabase가 JWT를 확인해 줘요 (verify_jwt 기본값)
    const { q } = await req.json().catch(() => ({ q: '' }));
    const query = String(q || '').trim().slice(0, 60);
    if (!query) return new Response(JSON.stringify({ items: [] }), { headers: { ...cors, 'Content-Type': 'application/json' } });
    const id = Deno.env.get('NAVER_CLIENT_ID'), secret = Deno.env.get('NAVER_CLIENT_SECRET');
    if (!id || !secret) return new Response(JSON.stringify({ error: 'NAVER 키가 설정되지 않았어요' }), { status: 500, headers: { ...cors, 'Content-Type': 'application/json' } });
    const r = await fetch('https://openapi.naver.com/v1/search/local.json?display=5&sort=random&query=' + encodeURIComponent(query), {
      headers: { 'X-Naver-Client-Id': id, 'X-Naver-Client-Secret': secret },
    });
    const j = await r.json();
    if (!r.ok) return new Response(JSON.stringify({ error: j.errorMessage || '네이버 검색 실패' }), { status: 502, headers: { ...cors, 'Content-Type': 'application/json' } });
    const items = (j.items || []).map((it: Record<string, string>) => {
      const x = Number(it.mapx), y = Number(it.mapy);
      const lng = x > 1000 ? x / 1e7 : x, lat = y > 1000 ? y / 1e7 : y;
      return {
        name: strip(it.title), category: strip(it.category), desc: strip(it.description), phone: it.telephone || '',
        address: it.address || '', road: it.roadAddress || '', link: it.link || '',
        lat: lat && lat > 30 && lat < 45 ? +lat.toFixed(6) : null, lng: lng && lng > 120 && lng < 135 ? +lng.toFixed(6) : null,
      };
    });
    return new Response(JSON.stringify({ items }), { headers: { ...cors, 'Content-Type': 'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...cors, 'Content-Type': 'application/json' } });
  }
});
