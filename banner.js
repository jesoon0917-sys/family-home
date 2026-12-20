// 첫 화면 슬라이드 배너: 사진이 부드럽게 바뀌고(크로스페이드 + 천천히 확대), 반짝이가 떠다녀요.
// 사진은 banner/ 폴더에 넣고 config.js의 BANNER_PHOTOS에 적어요.
(function () {
  const box = document.getElementById('banner');
  if (!box) return;
  const cfg = window.FAMILY_CONFIG || {};
  const list = (cfg.BANNER_PHOTOS || []).filter(x => x && (x.src || typeof x === 'string'))
    .map(x => typeof x === 'string' ? { src: x, caption: '' } : x);
  const slides = list.length ? list : [
    { bg: 'linear-gradient(135deg,#f9d9df,#f3c4d0 45%,#e8b7cf)', caption: '우리 가족 사진이 여기에 흘러가요' },
    { bg: 'linear-gradient(135deg,#fbe6d8,#f6cdd3 50%,#eabfd8)', caption: '함께한 날들을 모아요' },
    { bg: 'linear-gradient(135deg,#efe0f3,#f4cfdc 50%,#f9e3e4)', caption: '오늘도 사랑해요' }
  ];
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  box.innerHTML =
    slides.map((s, i) => `<figure class="bn-slide${i ? '' : ' on'}" aria-hidden="${i ? 'true' : 'false'}">` +
      (s.src ? `<img src="${esc(s.src)}" alt="${esc(s.caption || '가족 사진')}" ${i ? 'loading="lazy"' : ''}>` : `<div class="bn-ph" style="background:${s.bg}"></div>`) +
      (s.caption ? `<figcaption>${esc(s.caption)}</figcaption>` : '') + `</figure>`).join('') +
    `<div class="bn-glow"></div><div class="bn-sparkles" aria-hidden="true">${Array.from({ length: 16 }, (_, i) =>
      `<i style="left:${(i * 37 + 7) % 100}%;top:${(i * 53 + 11) % 90}%;animation-delay:${(i * 0.45).toFixed(2)}s;font-size:${8 + (i * 7) % 12}px">${i % 3 ? '✦' : '♡'}</i>`).join('')}</div>` +
    (slides.length > 1 ? `<div class="bn-dots" role="tablist">${slides.map((_, i) => `<button type="button" role="tab" aria-label="${i + 1}번째 사진" class="${i ? '' : 'on'}" data-i="${i}"></button>`).join('')}</div>` : '');
  const figs = [...box.querySelectorAll('.bn-slide')], dots = [...box.querySelectorAll('.bn-dots button')];
  let cur = 0, timer = null;
  const go = n => {
    cur = (n + figs.length) % figs.length;
    figs.forEach((f, i) => { f.classList.toggle('on', i === cur); f.setAttribute('aria-hidden', i === cur ? 'false' : 'true'); });
    dots.forEach((d, i) => d.classList.toggle('on', i === cur));
  };
  const play = () => { clearInterval(timer); if (figs.length > 1) timer = setInterval(() => go(cur + 1), 5000); };
  box.addEventListener('click', e => { const d = e.target.closest('[data-i]'); if (d) { go(+d.dataset.i); play(); } });
  let x0 = null;
  box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) { go(cur + (dx < 0 ? 1 : -1)); play(); } });
  document.addEventListener('visibilitychange', () => document.hidden ? clearInterval(timer) : play());
  play();
})();
