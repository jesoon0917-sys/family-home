// 사진·동영상 편집기 (브라우저 안에서만 동작, 서버로 보내지 않아요)
// window.FamilyEditor.photo(file) -> Promise<File|null>
// window.FamilyEditor.video(file) -> Promise<{ file: File|null, frames: File[] }>
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ---- 공통: 필터 프리셋 ----
  const BASE = { bright: 100, contrast: 100, sat: 100, warm: 0, tint: 0, blur: 0, vignette: 0, fade: 0, gray: 0, sepia: 0, hue: 0, sharpen: 0 };
  const PRESETS = [
    ['원본', {}],
    ['화사하게', { bright: 110, contrast: 105, sat: 115 }],
    ['샬랄라', { bright: 112, contrast: 92, sat: 105, tint: 25, fade: 12, vignette: 10 }],
    ['따뜻하게', { warm: 35, sat: 108 }],
    ['시원하게', { warm: -35, bright: 104 }],
    ['선명하게', { contrast: 122, sat: 120, sharpen: 40 }],
    ['부드럽게', { contrast: 90, fade: 18, bright: 106 }],
    ['빈티지', { sepia: 35, contrast: 95, fade: 15, vignette: 35, warm: 15 }],
    ['필름', { contrast: 110, sat: 85, fade: 10, warm: 10, vignette: 20 }],
    ['흑백', { gray: 100, contrast: 112 }],
    ['진한 흑백', { gray: 100, contrast: 145, vignette: 30 }],
    ['노을', { warm: 45, tint: 15, sat: 118, vignette: 15 }],
    ['꿈결', { blur: 0.6, bright: 110, fade: 22, tint: 18 }],
    ['도시', { sat: 80, contrast: 118, warm: -20 }]
  ];
  const ADJ = [
    ['bright', '밝기', 40, 180], ['contrast', '대비', 40, 180], ['sat', '채도', 0, 200], ['warm', '색온도', -60, 60],
    ['tint', '분홍빛', 0, 60], ['hue', '색조 돌리기', -180, 180], ['fade', '빛바램', 0, 60], ['vignette', '비네팅', 0, 80],
    ['blur', '흐림', 0, 8], ['sharpen', '선명도', 0, 100], ['sepia', '세피아', 0, 100], ['gray', '흑백', 0, 100]
  ];
  const cssFilter = a => `brightness(${a.bright}%) contrast(${a.contrast}%) saturate(${a.sat}%) grayscale(${a.gray}%) sepia(${a.sepia}%) hue-rotate(${a.hue}deg)` + (a.blur ? ` blur(${a.blur}px)` : '');
  function overlays(ctx, w, h, a) {
    if (a.warm) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = Math.abs(a.warm) / 100; ctx.fillStyle = a.warm > 0 ? '#ff9a3c' : '#3c8cff'; ctx.fillRect(0, 0, w, h); ctx.restore(); }
    if (a.tint) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = a.tint / 100; ctx.fillStyle = '#ff7fae'; ctx.fillRect(0, 0, w, h); ctx.restore(); }
    if (a.fade) { ctx.save(); ctx.globalAlpha = a.fade / 100; ctx.fillStyle = '#fff6f2'; ctx.fillRect(0, 0, w, h); ctx.restore(); }
    if (a.vignette) { ctx.save(); const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) / 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(30,10,20,${a.vignette / 100})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore(); }
  }
  function sharpen(ctx, w, h, amt) {
    if (!amt || w * h > 4.5e6) return;
    const src = ctx.getImageData(0, 0, w, h), d = src.data, o = new Uint8ClampedArray(d), k = amt / 100;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const v = d[i + c] * (1 + 4 * k) - k * (d[i - 4 + c] + d[i + 4 + c] + d[i - w * 4 + c] + d[i + w * 4 + c]);
        o[i + c] = v;
      }
    }
    src.data.set(o); ctx.putImageData(src, 0, 0);
  }

  const FONTS = [['기본', '"Noto Sans KR",sans-serif', 700], ['명조', '"Gowun Batang",serif', 700], ['손글씨', '"Nanum Pen Script",cursive', 400], ['동글', '"Jua",sans-serif', 400]];
  const COLORS = ['#ffffff', '#3e1a2f', '#6d3355', '#e7a9b8', '#ff5d7a', '#ffb347', '#ffe066', '#7bd389', '#5aa9e6', '#9b7be0', '#000000'];
  const STICKERS = '❤️ 💕 💖 🌸 🌷 🌹 🌼 ✨ ⭐ 🌟 🎉 🎂 🎁 🎈 👑 🍀 ☀️ 🌈 ☁️ 🌙 🐶 🐾 🍰 🍓 🍜 🍖 ☕ 🏖️ ⛰️ 🚗 ✈️ 📍 👍 😊 😍 🥰 😂 😎 🤗 👵 👨 👩 🧒 💐 🎀'.split(' ');
  const FRAMES = [['없음', 'none'], ['흰 테두리', 'white'], ['폴라로이드', 'polaroid'], ['둥근 모서리', 'round'], ['분홍 리본', 'pink'], ['필름', 'film'], ['원형', 'circle']];
  const RATIOS = [['원본', 0], ['1:1', 1], ['4:5', 4 / 5], ['3:4', 3 / 4], ['4:3', 4 / 3], ['16:9', 16 / 9], ['9:16', 9 / 16]];

  // ---- 대화상자 틀 ----
  function shell(title) {
    let d = $('#edDlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'edDlg'; d.className = 'ed'; document.body.appendChild(d); }
    d.innerHTML = `<div class="ed-top"><button type="button" class="ghost small" data-ed="cancel">취소</button><b>${esc(title)}</b><div class="row" style="gap:6px"><button type="button" class="ghost small" data-ed="undo">되돌리기</button><button type="button" class="small" data-ed="done">완료</button></div></div>
      <div class="ed-stage"><canvas class="ed-cv"></canvas></div><div class="ed-tabs" role="tablist"></div><div class="ed-panel"></div>`;
    d.showModal();
    return d;
  }
  const loadImg = file => new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = u; });

  // ================= 사진 편집기 =================
  function photo(file) {
    return new Promise(async resolve => {
      let img; try { img = await loadImg(file); } catch (e) { alert('사진을 열 수 없어요.'); return resolve(null); }
      const d = shell('사진 편집'), cv = $('.ed-cv', d), ctx = cv.getContext('2d');
      const fresh = () => ({ rot: 0, flipH: false, flipV: false, straighten: 0, ratio: 0, zoom: 1, panX: 0, panY: 0, adj: { ...BASE }, preset: '원본', layers: [], strokes: [], frame: 'none', frameColor: '#ffffff', bg: '' });
      let S = fresh(), hist = [], tab = 'crop', sel = -1, brush = { color: '#ff5d7a', size: 8, mode: 'pen' };
      const push = () => { hist.push(JSON.stringify(S)); if (hist.length > 40) hist.shift(); };
      // 출력 크기 계산
      function geom(maxSide) {
        const rw = S.rot % 2 ? img.naturalHeight : img.naturalWidth, rh = S.rot % 2 ? img.naturalWidth : img.naturalHeight;
        const r = S.ratio || rw / rh;
        let cw = rw, ch = rw / r; if (ch > rh) { ch = rh; cw = rh * r; }
        cw /= S.zoom; ch /= S.zoom;
        const cx = rw / 2 + S.panX * (rw - cw) / 2, cy = rh / 2 + S.panY * (rh - ch) / 2;
        const sc = Math.min(1, maxSide / Math.max(cw, ch));
        return { rw, rh, cw, ch, cx, cy, sc, W: Math.round(cw * sc), H: Math.round(ch * sc) };
      }
      function render(c, maxSide, final) {
        const g = geom(maxSide), x = c.getContext('2d');
        const pad = S.frame === 'polaroid' ? Math.round(g.W * 0.06) : S.frame === 'white' ? Math.round(g.W * 0.04) : S.frame === 'film' ? Math.round(g.W * 0.05) : 0;
        const bottom = S.frame === 'polaroid' ? Math.round(g.W * 0.2) : pad;
        c.width = g.W + pad * 2; c.height = g.H + pad + bottom;
        x.save();
        if (S.frame === 'polaroid' || S.frame === 'white') { x.fillStyle = S.frameColor; x.fillRect(0, 0, c.width, c.height); }
        if (S.frame === 'film') { x.fillStyle = '#1b1416'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#efe6e9'; for (let i = pad; i < c.width - pad; i += pad * 1.4) { x.fillRect(i, pad * 0.25, pad * 0.7, pad * 0.5); x.fillRect(i, c.height - pad * 0.75, pad * 0.7, pad * 0.5); } }
        x.translate(pad, pad);
        x.beginPath();
        if (S.frame === 'round') { const r = g.W * 0.06; x.roundRect ? x.roundRect(0, 0, g.W, g.H, r) : x.rect(0, 0, g.W, g.H); x.clip(); }
        else if (S.frame === 'circle') { x.ellipse(g.W / 2, g.H / 2, g.W / 2, g.H / 2, 0, 0, Math.PI * 2); x.clip(); }
        else { x.rect(0, 0, g.W, g.H); x.clip(); }
        // 사진
        x.save();
        x.filter = cssFilter({ ...S.adj, blur: S.adj.blur * g.sc * (final ? 1 : 1) });
        x.scale(g.sc, g.sc);
        x.translate(g.cw / 2, g.ch / 2);
        x.rotate(S.straighten * Math.PI / 180);
        const extra = 1 + Math.abs(Math.sin(S.straighten * Math.PI / 180)) * 1.2;
        x.scale(extra, extra);
        x.translate(g.rw / 2 - g.cx, g.rh / 2 - g.cy);
        x.rotate(S.rot * Math.PI / 2);
        x.scale(S.flipH ? -1 : 1, S.flipV ? -1 : 1);
        x.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
        x.restore();
        x.filter = 'none';
        if (final) sharpen(x, Math.round(g.W), Math.round(g.H), S.adj.sharpen);
        overlays(x, g.W, g.H, S.adj);
        // 그리기
        for (const st of S.strokes) {
          x.save(); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = st.color; x.lineWidth = st.size * g.W / 600;
          if (st.mode === 'glow') { x.shadowColor = st.color; x.shadowBlur = st.size * g.W / 300; x.strokeStyle = '#fff'; }
          if (st.mode === 'marker') x.globalAlpha = 0.45;
          x.beginPath(); st.pts.forEach(([px, py], i) => i ? x.lineTo(px * g.W, py * g.H) : x.moveTo(px * g.W, py * g.H)); x.stroke(); x.restore();
        }
        // 글자·스티커
        S.layers.forEach((L, i) => {
          const fs = L.size * g.W / 600; x.save(); x.translate(L.x * g.W, L.y * g.H); x.rotate((L.rot || 0) * Math.PI / 180);
          x.textAlign = 'center'; x.textBaseline = 'middle';
          if (L.type === 'sticker') { x.font = `${fs}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.fillText(L.text, 0, 0); }
          else {
            const f = FONTS.find(z => z[0] === L.font) || FONTS[0]; x.font = `${f[2]} ${fs}px ${f[1]}`;
            const lines = String(L.text).split('\n'), lh = fs * 1.25, top = -(lines.length - 1) * lh / 2;
            if (L.box) { const wmax = Math.max(...lines.map(s => x.measureText(s).width)); x.fillStyle = L.box; x.globalAlpha = 0.85; const pw = fs * 0.5; x.beginPath(); (x.roundRect ? x.roundRect(-wmax / 2 - pw, top - lh / 2 - pw * 0.4, wmax + pw * 2, lh * lines.length + pw * 0.8, fs * 0.3) : x.rect(-wmax / 2 - pw, top - lh / 2, wmax + pw * 2, lh * lines.length)); x.fill(); x.globalAlpha = 1; }
            if (L.shadow) { x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = fs * 0.25; x.shadowOffsetY = fs * 0.06; }
            if (L.stroke) { x.lineWidth = fs * 0.14; x.strokeStyle = L.stroke; x.lineJoin = 'round'; lines.forEach((s, k) => x.strokeText(s, 0, top + k * lh)); }
            x.fillStyle = L.color; lines.forEach((s, k) => x.fillText(s, 0, top + k * lh));
          }
          if (!final && i === sel) { x.restore(); x.save(); x.translate(L.x * g.W, L.y * g.H); x.strokeStyle = '#ff5d7a'; x.setLineDash([6, 4]); x.lineWidth = 2; x.strokeRect(-fs * 1.4, -fs * 0.9, fs * 2.8, fs * 1.8); }
          x.restore();
        });
        x.restore();
        if (S.frame === 'polaroid' && S.caption) { x.fillStyle = '#5b3a4a'; x.font = `${Math.round(g.W * 0.06)}px "Nanum Pen Script",cursive`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(S.caption, c.width / 2, c.height - bottom / 2); }
        if (S.frame === 'pink') { x.strokeStyle = '#e7a9b8'; x.lineWidth = Math.max(6, g.W * 0.025); x.strokeRect(x.lineWidth / 2, x.lineWidth / 2, c.width - x.lineWidth, c.height - x.lineWidth); x.font = `${Math.round(g.W * 0.08)}px sans-serif`; x.textAlign = 'center'; x.fillText('🎀', c.width / 2, g.W * 0.06); }
        return { g, pad };
      }
      let lastG = null;
      const draw = () => { const r = render(cv, 1000, false); lastG = r; };
      // 패널
      const TABS = [['crop', '자르기·회전'], ['adj', '보정'], ['filter', '필터'], ['text', '글자'], ['sticker', '스티커'], ['draw', '그리기'], ['frame', '액자']];
      const tabsEl = $('.ed-tabs', d), panel = $('.ed-panel', d);
      tabsEl.innerHTML = TABS.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}">${l}</button>`).join('');
      const slider = (k, l, mn, mx, v, st = 1) => `<label class="ed-sl"><span>${l}</span><input type="range" min="${mn}" max="${mx}" step="${st}" value="${v}" data-adj="${k}"><output>${v}</output></label>`;
      function drawPanel() {
        tabsEl.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
        let h = '';
        if (tab === 'crop') h = `<div class="ed-row">${RATIOS.map(([l, r]) => `<button type="button" class="chipb" data-ratio="${r}" aria-pressed="${S.ratio === r}">${l}</button>`).join('')}</div>
          <div class="ed-row"><button type="button" class="chipb" data-op="rotL">⟲ 왼쪽으로</button><button type="button" class="chipb" data-op="rotR">⟳ 오른쪽으로</button><button type="button" class="chipb" data-op="flipH">⇋ 좌우 뒤집기</button><button type="button" class="chipb" data-op="flipV">⇵ 위아래 뒤집기</button></div>
          ${slider('zoom', '확대', 1, 4, S.zoom, 0.01)}${slider('straighten', '수평 맞추기', -20, 20, S.straighten, 0.5)}<p class="ed-hint">사진을 손가락으로 끌어서 위치를 옮겨요.</p>`;
        if (tab === 'adj') h = ADJ.map(([k, l, mn, mx]) => slider(k, l, mn, mx, S.adj[k], k === 'blur' ? 0.1 : 1)).join('') + `<button type="button" class="chipb" data-op="resetAdj">보정 처음으로</button>`;
        if (tab === 'filter') h = `<div class="ed-grid">${PRESETS.map(([n]) => `<button type="button" class="ed-pre" data-preset="${n}" aria-pressed="${S.preset === n}"><canvas width="72" height="72"></canvas><span>${n}</span></button>`).join('')}</div>`;
        if (tab === 'text') {
          const L = S.layers[sel]?.type === 'text' ? S.layers[sel] : null;
          h = `<div class="ed-row"><button type="button" class="small" data-op="addText">+ 글자 넣기</button>${L ? '<button type="button" class="chipb" data-op="delLayer">이 글자 지우기</button>' : ''}</div>` + (L ? `
            <textarea class="ed-ta" data-lt="text" rows="2">${esc(L.text)}</textarea>
            <div class="ed-row">${FONTS.map(([n, f, w]) => `<button type="button" class="chipb" data-lf="${n}" aria-pressed="${L.font === n}" style="font-family:${esc(f)};font-weight:${w}">${n}</button>`).join('')}</div>
            <div class="ed-row">${COLORS.map(c => `<button type="button" class="sw" data-lc="${c}" aria-pressed="${L.color === c}" style="background:${c}" aria-label="글자색"></button>`).join('')}</div>
            ${slider('lsize', '크기', 12, 200, L.size)}${slider('lrot', '기울기', -45, 45, L.rot || 0)}
            <div class="ed-row"><button type="button" class="chipb" data-lo="shadow" aria-pressed="${!!L.shadow}">그림자</button><button type="button" class="chipb" data-lo="stroke" aria-pressed="${!!L.stroke}">테두리</button><button type="button" class="chipb" data-lo="box" aria-pressed="${!!L.box}">말풍선 배경</button></div>
            <p class="ed-hint">사진 위의 글자를 끌어서 옮겨요.</p>` : '<p class="ed-hint">글자를 넣은 뒤 사진 위에서 끌어서 옮길 수 있어요. 넣은 글자를 누르면 다시 고칠 수 있어요.</p>');
        }
        if (tab === 'sticker') { const L = S.layers[sel]?.type === 'sticker' ? S.layers[sel] : null;
          h = `<div class="ed-stk">${STICKERS.map(s => `<button type="button" data-stk="${s}">${s}</button>`).join('')}</div>` + (L ? `${slider('lsize', '크기', 20, 300, L.size)}${slider('lrot', '기울기', -60, 60, L.rot || 0)}<button type="button" class="chipb" data-op="delLayer">이 스티커 지우기</button>` : '<p class="ed-hint">스티커를 누르면 사진 가운데에 붙어요. 끌어서 옮겨요.</p>'); }
        if (tab === 'draw') h = `<div class="ed-row"><button type="button" class="chipb" data-bm="pen" aria-pressed="${brush.mode === 'pen'}">펜</button><button type="button" class="chipb" data-bm="marker" aria-pressed="${brush.mode === 'marker'}">형광펜</button><button type="button" class="chipb" data-bm="glow" aria-pressed="${brush.mode === 'glow'}">네온</button><button type="button" class="chipb" data-op="clearDraw">그린 것 지우기</button></div>
          <div class="ed-row">${COLORS.map(c => `<button type="button" class="sw" data-bc="${c}" aria-pressed="${brush.color === c}" style="background:${c}" aria-label="펜 색"></button>`).join('')}</div>${slider('bsize', '굵기', 2, 40, brush.size)}<p class="ed-hint">사진 위에 손가락으로 그려요.</p>`;
        if (tab === 'frame') h = `<div class="ed-row">${FRAMES.map(([l, v]) => `<button type="button" class="chipb" data-frame="${v}" aria-pressed="${S.frame === v}">${l}</button>`).join('')}</div>` +
          (S.frame === 'polaroid' || S.frame === 'white' ? `<div class="ed-row">${['#ffffff', '#fbf1ef', '#f6d6dd', '#3e1a2f', '#f4ead5'].map(c => `<button type="button" class="sw" data-fc="${c}" aria-pressed="${S.frameColor === c}" style="background:${c}" aria-label="액자 색"></button>`).join('')}</div>` : '') +
          (S.frame === 'polaroid' ? `<input class="ed-in" data-cap="1" placeholder="폴라로이드 아래 손글씨 (예: 2026 제주)" value="${esc(S.caption || '')}">` : '');
        panel.innerHTML = h;
        if (tab === 'filter') panel.querySelectorAll('.ed-pre canvas').forEach((c, i) => {
          const x = c.getContext('2d'), a = { ...BASE, ...PRESETS[i][1] }, s = Math.min(img.naturalWidth, img.naturalHeight);
          x.filter = cssFilter(a); x.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 72, 72); x.filter = 'none'; overlays(x, 72, 72, a);
        });
      }
      drawPanel(); draw();
      // 입력 처리
      d.addEventListener('input', e => {
        const t = e.target;
        if (t.dataset.adj) {
          const k = t.dataset.adj, v = +t.value; t.nextElementSibling && (t.nextElementSibling.textContent = Math.round(v * 100) / 100);
          if (k in S.adj) { S.adj[k] = v; S.preset = ''; }
          else if (k === 'zoom') S.zoom = v; else if (k === 'straighten') S.straighten = v;
          else if (k === 'lsize' && S.layers[sel]) S.layers[sel].size = v; else if (k === 'lrot' && S.layers[sel]) S.layers[sel].rot = v;
          else if (k === 'bsize') brush.size = v;
          draw();
        }
        if (t.dataset.lt && S.layers[sel]) { S.layers[sel].text = t.value || ' '; draw(); }
        if (t.dataset.cap) { S.caption = t.value; draw(); }
      });
      d.addEventListener('change', e => { if (e.target.matches('input[type=range],textarea,.ed-in')) push(); });
      d.addEventListener('pointerdown', e => { if (e.target.matches('input[type=range]')) push(); }, true);
      d.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || !d.contains(b)) return; const v = b.dataset;
        if (v.ed === 'cancel') { d.close(); return resolve(null); }
        if (v.ed === 'undo') { if (hist.length) { S = JSON.parse(hist.pop()); sel = -1; drawPanel(); draw(); } return; }
        if (v.ed === 'done') {
          b.disabled = true; b.textContent = '저장 중…';
          const out = document.createElement('canvas'); render(out, 2400, true);
          const isPng = S.frame === 'circle' || S.frame === 'round';
          out.toBlob(bl => { d.close(); resolve(bl ? new File([bl], file.name.replace(/\.[^.]+$/, '') + (isPng ? '.png' : '.jpg'), { type: bl.type }) : null); }, isPng ? 'image/png' : 'image/jpeg', 0.92);
          return;
        }
        if (v.tab) { tab = v.tab; if (!['text', 'sticker'].includes(tab)) sel = -1; drawPanel(); draw(); return; }
        push();
        if (v.ratio != null) { S.ratio = +v.ratio; S.panX = S.panY = 0; }
        if (v.op === 'rotL') S.rot = (S.rot + 3) % 4; if (v.op === 'rotR') S.rot = (S.rot + 1) % 4;
        if (v.op === 'flipH') S.flipH = !S.flipH; if (v.op === 'flipV') S.flipV = !S.flipV;
        if (v.op === 'resetAdj') { S.adj = { ...BASE }; S.preset = '원본'; }
        if (v.preset) { S.adj = { ...BASE, ...(PRESETS.find(p => p[0] === v.preset) || [, {}])[1] }; S.preset = v.preset; }
        if (v.op === 'addText') { S.layers.push({ type: 'text', text: '우리 가족', x: 0.5, y: 0.8, size: 60, color: '#ffffff', font: '손글씨', shadow: true, stroke: '', box: '' }); sel = S.layers.length - 1; }
        if (v.stk) { S.layers.push({ type: 'sticker', text: v.stk, x: 0.3 + Math.random() * 0.4, y: 0.3 + Math.random() * 0.4, size: 90, rot: 0 }); sel = S.layers.length - 1; }
        if (v.op === 'delLayer' && sel >= 0) { S.layers.splice(sel, 1); sel = -1; }
        if (v.lf && S.layers[sel]) S.layers[sel].font = v.lf;
        if (v.lc && S.layers[sel]) S.layers[sel].color = v.lc;
        if (v.lo && S.layers[sel]) { const L = S.layers[sel]; if (v.lo === 'shadow') L.shadow = !L.shadow; if (v.lo === 'stroke') L.stroke = L.stroke ? '' : (L.color === '#ffffff' ? '#3e1a2f' : '#ffffff'); if (v.lo === 'box') L.box = L.box ? '' : (L.color === '#ffffff' ? '#6d3355' : '#ffffff'); }
        if (v.bm) brush.mode = v.bm; if (v.bc) brush.color = v.bc;
        if (v.op === 'clearDraw') S.strokes = [];
        if (v.frame) S.frame = v.frame; if (v.fc) S.frameColor = v.fc;
        drawPanel(); draw();
      });
      // 끌기: 자르기=사진 옮기기, 글자/스티커=옮기기, 그리기=그리기
      let drag = null;
      const pos = e => { const r = cv.getBoundingClientRect(), k = cv.width / r.width, pad = lastG?.pad || 0, g = lastG.g;
        return [((e.clientX - r.left) * k - pad) / g.W, ((e.clientY - r.top) * k - pad) / g.H]; };
      cv.addEventListener('pointerdown', e => {
        if (!lastG) return; cv.setPointerCapture(e.pointerId); const [px, py] = pos(e);
        if (tab === 'draw') { push(); const st = { color: brush.color, size: brush.size, mode: brush.mode, pts: [[px, py]] }; S.strokes.push(st); drag = { st }; return; }
        if (tab === 'text' || tab === 'sticker' || tab === 'adj' || tab === 'filter' || tab === 'frame') {
          let hit = -1; S.layers.forEach((L, i) => { const r = L.size / 600 * 1.3; if (Math.abs(L.x - px) < r * 1.4 && Math.abs(L.y - py) < r * lastG.g.W / lastG.g.H) hit = i; });
          if (hit >= 0) { push(); sel = hit; const L = S.layers[hit]; if (tab !== L.type) { tab = L.type; } drag = { layer: L, dx: L.x - px, dy: L.y - py }; drawPanel(); draw(); return; }
          if (tab === 'text' || tab === 'sticker') { sel = -1; drawPanel(); draw(); return; }
        }
        if (tab === 'crop') { push(); drag = { pan: true, x: e.clientX, y: e.clientY, px: S.panX, py: S.panY }; }
      });
      cv.addEventListener('pointermove', e => {
        if (!drag) return;
        if (drag.st) { drag.st.pts.push(pos(e)); draw(); }
        else if (drag.layer) { const [px, py] = pos(e); drag.layer.x = clamp(px + drag.dx, 0, 1); drag.layer.y = clamp(py + drag.dy, 0, 1); draw(); }
        else if (drag.pan) { const r = cv.getBoundingClientRect(); S.panX = clamp(drag.px - (e.clientX - drag.x) / r.width * 2 * S.zoom, -1, 1); S.panY = clamp(drag.py - (e.clientY - drag.y) / r.height * 2 * S.zoom, -1, 1); draw(); }
      });
      const end = () => { drag = null; };
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
      d.addEventListener('cancel', e => { e.preventDefault(); d.close(); resolve(null); }, { once: true });
    });
  }

  // ================= 동영상 편집기 =================
  function video(file) {
    return new Promise(resolve => {
      const d = shell('동영상 편집'), cv = $('.ed-cv', d), ctx = cv.getContext('2d');
      const url = URL.createObjectURL(file), v = document.createElement('video');
      v.src = url; v.playsInline = true; v.muted = true; v.preload = 'auto';
      let S = { start: 0, end: 0, speed: 1, mute: false, vol: 100, rot: 0, flipH: false, ratio: 0, adj: { ...BASE }, preset: '원본', text: '', textPos: 'bottom', textColor: '#ffffff', font: '손글씨', fadeIn: false, fadeOut: false, bgm: null }, hist = [], tab = 'trim', frames = [];
      const push = () => { hist.push(JSON.stringify({ ...S, bgm: null })); if (hist.length > 30) hist.shift(); };
      const tabsEl = $('.ed-tabs', d), panel = $('.ed-panel', d);
      const TABS = [['trim', '자르기'], ['filter', '필터'], ['adj', '보정'], ['text', '자막'], ['frame', '화면'], ['sound', '소리·속도'], ['shot', '사진 뽑기']];
      tabsEl.innerHTML = TABS.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}">${l}</button>`).join('');
      const fmt = t => { t = Math.max(0, t || 0); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') + '.' + Math.floor((t % 1) * 10); };
      const slider = (k, l, mn, mx, val, st = 1, show) => `<label class="ed-sl"><span>${l}</span><input type="range" min="${mn}" max="${mx}" step="${st}" value="${val}" data-v="${k}"><output>${show ?? val}</output></label>`;
      function dims(maxSide) {
        const vw = v.videoWidth || 640, vh = v.videoHeight || 360, rw = S.rot % 2 ? vh : vw, rh = S.rot % 2 ? vw : vh;
        const r = S.ratio || rw / rh; let cw = rw, ch = rw / r; if (ch > rh) { ch = rh; cw = rh * r; }
        const sc = Math.min(1, maxSide / Math.max(cw, ch)); return { vw, vh, rw, rh, cw, ch, sc, W: Math.round(cw * sc / 2) * 2, H: Math.round(ch * sc / 2) * 2 };
      }
      function frame(c, x, g, t, el = v) {
        x.save(); x.fillStyle = '#000'; x.fillRect(0, 0, g.W, g.H);
        x.filter = cssFilter(S.adj); x.scale(g.sc, g.sc); x.translate(g.cw / 2, g.ch / 2); x.rotate(S.rot * Math.PI / 2); x.scale(S.flipH ? -1 : 1, 1);
        x.drawImage(el, -g.vw / 2, -g.vh / 2); x.restore(); x.filter = 'none';
        overlays(x, g.W, g.H, S.adj);
        if (S.text) {
          const f = FONTS.find(z => z[0] === S.font) || FONTS[0], fs = g.W / 14; x.save(); x.font = `${f[2]} ${fs}px ${f[1]}`; x.textAlign = 'center'; x.textBaseline = 'middle';
          x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = fs * 0.3; x.fillStyle = S.textColor; const lines = S.text.split('\n'), lh = fs * 1.25;
          const y0 = S.textPos === 'top' ? fs * 1.2 : S.textPos === 'middle' ? g.H / 2 - (lines.length - 1) * lh / 2 : g.H - fs * 1.2 - (lines.length - 1) * lh;
          lines.forEach((s, k) => x.fillText(s, g.W / 2, y0 + k * lh)); x.restore();
        }
        if (t != null) { const len = (S.end - S.start) || 1, a = S.fadeIn && t - S.start < 1 ? 1 - (t - S.start) : S.fadeOut && S.end - t < 1 ? 1 - (S.end - t) : 0; if (a > 0) { x.fillStyle = `rgba(0,0,0,${clamp(a, 0, 1)})`; x.fillRect(0, 0, g.W, g.H); } }
      }
      const draw = () => { const g = dims(960); cv.width = g.W; cv.height = g.H; frame(cv, ctx, g, v.currentTime); };
      function drawPanel() {
        tabsEl.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
        const dur = v.duration || 0; let h = '';
        const play = `<div class="ed-row"><button type="button" class="chipb" data-op="play">${v.paused ? '▶ 재생' : '⏸ 멈춤'}</button><span class="ed-hint" id="edTime">${fmt(v.currentTime)} / ${fmt(dur)}</span></div>${slider('seek', '위치', 0, dur, v.currentTime, 0.05, fmt(v.currentTime))}`;
        if (tab === 'trim') h = play + slider('start', '시작', 0, dur, S.start, 0.05, fmt(S.start)) + slider('end', '끝', 0, dur, S.end, 0.05, fmt(S.end)) +
          `<div class="ed-row"><button type="button" class="chipb" data-op="setStart">지금을 시작으로</button><button type="button" class="chipb" data-op="setEnd">지금을 끝으로</button></div><p class="ed-hint">남길 길이 ${fmt(S.end - S.start)} · 완료를 누르면 그 길이만큼 실제 시간으로 녹화돼요.</p>`;
        if (tab === 'filter') h = `<div class="ed-grid">${PRESETS.map(([n]) => `<button type="button" class="ed-pre" data-preset="${n}" aria-pressed="${S.preset === n}"><span class="ed-pre-dot" style="filter:${cssFilter({ ...BASE, ...(PRESETS.find(p => p[0] === n)[1]) })}"></span><span>${n}</span></button>`).join('')}</div>`;
        if (tab === 'adj') h = ADJ.filter(a => a[0] !== 'sharpen').map(([k, l, mn, mx]) => slider('a_' + k, l, mn, mx, S.adj[k], k === 'blur' ? 0.1 : 1)).join('');
        if (tab === 'text') h = `<textarea class="ed-ta" data-tt="1" rows="2" placeholder="영상 위에 넣을 자막">${esc(S.text)}</textarea>
          <div class="ed-row">${[['top', '위'], ['middle', '가운데'], ['bottom', '아래']].map(([k, l]) => `<button type="button" class="chipb" data-tp="${k}" aria-pressed="${S.textPos === k}">${l}</button>`).join('')}</div>
          <div class="ed-row">${FONTS.map(([n, f, w]) => `<button type="button" class="chipb" data-tf="${n}" aria-pressed="${S.font === n}" style="font-family:${esc(f)};font-weight:${w}">${n}</button>`).join('')}</div>
          <div class="ed-row">${COLORS.map(c => `<button type="button" class="sw" data-tc="${c}" aria-pressed="${S.textColor === c}" style="background:${c}" aria-label="자막 색"></button>`).join('')}</div>`;
        if (tab === 'frame') h = `<div class="ed-row">${RATIOS.map(([l, r]) => `<button type="button" class="chipb" data-ratio="${r}" aria-pressed="${S.ratio === r}">${l}</button>`).join('')}</div>
          <div class="ed-row"><button type="button" class="chipb" data-op="rot">⟳ 돌리기</button><button type="button" class="chipb" data-op="flipH">⇋ 좌우 뒤집기</button><button type="button" class="chipb" data-op="fadeIn" aria-pressed="${S.fadeIn}">시작 페이드인</button><button type="button" class="chipb" data-op="fadeOut" aria-pressed="${S.fadeOut}">끝 페이드아웃</button></div>`;
        if (tab === 'sound') h = `<div class="ed-row">${[0.5, 0.75, 1, 1.25, 1.5, 2].map(s => `<button type="button" class="chipb" data-speed="${s}" aria-pressed="${S.speed === s}">${s}배</button>`).join('')}</div>
          <div class="ed-row"><button type="button" class="chipb" data-op="mute" aria-pressed="${S.mute}">원래 소리 끄기</button></div>${S.mute ? '' : slider('vol', '원래 소리 크기', 0, 150, S.vol)}
          <label class="ed-sl" style="grid-template-columns:1fr"><span>배경음악 넣기 (내 휴대폰의 음악 파일)</span><input type="file" accept="audio/*" data-bgm="1"></label>${S.bgm ? `<p class="ed-hint">🎵 ${esc(S.bgm.name)}</p>` : ''}`;
        if (tab === 'shot') h = play + `<div class="ed-row"><button type="button" class="small" data-op="shot">📸 지금 장면을 사진으로</button></div><p class="ed-hint">뽑은 사진 ${frames.length}장은 완료할 때 같이 올라가요.</p>`;
        panel.innerHTML = h;
      }
      v.addEventListener('loadedmetadata', () => { S.end = v.duration; v.currentTime = 0.01; drawPanel(); });
      v.addEventListener('seeked', draw); v.addEventListener('loadeddata', draw);
      let raf = 0; const loop = () => { draw(); const tm = $('#edTime'); if (tm) tm.textContent = fmt(v.currentTime) + ' / ' + fmt(v.duration); const sk = panel.querySelector('[data-v=seek]'); if (sk && document.activeElement !== sk) { sk.value = v.currentTime; sk.nextElementSibling.textContent = fmt(v.currentTime); } if (v.currentTime >= S.end) { v.pause(); } if (!v.paused) raf = requestAnimationFrame(loop); };
      v.addEventListener('play', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); drawPanel(); });
      v.addEventListener('pause', () => drawPanel());
      d.addEventListener('input', e => {
        const t = e.target, k = t.dataset.v; if (k) {
          const val = +t.value; const out = t.nextElementSibling;
          if (k === 'seek') { v.currentTime = val; out.textContent = fmt(val); }
          if (k === 'start') { S.start = Math.min(val, S.end - 0.3); v.currentTime = S.start; out.textContent = fmt(S.start); }
          if (k === 'end') { S.end = Math.max(val, S.start + 0.3); v.currentTime = S.end; out.textContent = fmt(S.end); }
          if (k === 'vol') { S.vol = val; out.textContent = val; }
          if (k.startsWith('a_')) { S.adj[k.slice(2)] = val; S.preset = ''; out.textContent = val; draw(); }
        }
        if (t.dataset.tt) { S.text = t.value; draw(); }
      });
      d.addEventListener('change', e => { if (e.target.dataset.bgm) { S.bgm = e.target.files[0] || null; drawPanel(); } });
      d.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b || !d.contains(b)) return; const o = b.dataset;
        if (o.ed === 'cancel') { v.pause(); d.close(); URL.revokeObjectURL(url); return resolve({ file: null, frames }); }
        if (o.ed === 'undo') { if (hist.length) { const keep = S.bgm; S = JSON.parse(hist.pop()); S.bgm = keep; drawPanel(); draw(); } return; }
        if (o.ed === 'done') return exportVideo(b);
        if (o.tab) { tab = o.tab; drawPanel(); return; }
        if (o.op === 'play') { if (v.paused) { if (v.currentTime >= S.end || v.currentTime < S.start) v.currentTime = S.start; v.playbackRate = S.speed; v.play(); } else v.pause(); return; }
        if (o.op === 'shot') { const g = dims(2400), c = document.createElement('canvas'); c.width = g.W; c.height = g.H; frame(c, c.getContext('2d'), g, null); c.toBlob(bl => { if (bl) frames.push(new File([bl], file.name.replace(/\.[^.]+$/, '') + '-장면' + (frames.length + 1) + '.jpg', { type: 'image/jpeg' })); drawPanel(); }, 'image/jpeg', 0.92); return; }
        push();
        if (o.op === 'setStart') S.start = Math.min(v.currentTime, S.end - 0.3); if (o.op === 'setEnd') S.end = Math.max(v.currentTime, S.start + 0.3);
        if (o.preset) { S.adj = { ...BASE, ...(PRESETS.find(p => p[0] === o.preset) || [, {}])[1] }; S.preset = o.preset; }
        if (o.tp) S.textPos = o.tp; if (o.tf) S.font = o.tf; if (o.tc) S.textColor = o.tc;
        if (o.ratio != null) S.ratio = +o.ratio; if (o.op === 'rot') S.rot = (S.rot + 1) % 4; if (o.op === 'flipH') S.flipH = !S.flipH;
        if (o.op === 'fadeIn') S.fadeIn = !S.fadeIn; if (o.op === 'fadeOut') S.fadeOut = !S.fadeOut;
        if (o.speed) S.speed = +o.speed; if (o.op === 'mute') S.mute = !S.mute;
        drawPanel(); draw();
      });
      async function exportVideo(btn) {
        if (!window.MediaRecorder || !cv.captureStream) { alert('이 브라우저는 동영상 저장을 지원하지 않아요. 크롬이나 사파리 최신 버전에서 해 주세요.'); return; }
        btn.disabled = true; v.pause();
        const g = dims(1280), out = document.createElement('canvas'); out.width = g.W; out.height = g.H; const ox = out.getContext('2d');
        const stream = out.captureStream(30);
        let ac = null, bgmEl = null, src = v;
        try {
          ac = new (window.AudioContext || window.webkitAudioContext)(); const dest = ac.createMediaStreamDestination();
          const v2 = document.createElement('video'); v2.src = url; v2.playsInline = true; v2.preload = 'auto'; await new Promise(r => { v2.onloadeddata = r; });
          if (!S.mute) { const srcN = ac.createMediaElementSource(v2), gn = ac.createGain(); gn.gain.value = S.vol / 100; srcN.connect(gn).connect(dest); }
          if (S.bgm) { bgmEl = new Audio(URL.createObjectURL(S.bgm)); const bn = ac.createMediaElementSource(bgmEl), bg = ac.createGain(); bg.gain.value = 0.6; bn.connect(bg).connect(dest); }
          dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
          src = v2;
        } catch (e) { src = v; }
        const types = ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
        const mime = types.find(t => MediaRecorder.isTypeSupported(t)) || '';
        const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 5e6 } : undefined), chunks = [];
        rec.ondataavailable = e => e.data.size && chunks.push(e.data);
        const total = (S.end - S.start) / S.speed;
        panel.innerHTML = `<p class="ed-hint">동영상 만드는 중이에요. 화면을 끄지 말고 기다려 주세요. (약 ${Math.ceil(total)}초)</p><div class="ed-prog"><i style="width:0%"></i></div>`;
        const bar = panel.querySelector('.ed-prog i');
        src.currentTime = S.start; await new Promise(r => { src.onseeked = r; });
        src.playbackRate = S.speed; src.muted = S.mute;
        rec.start(250); if (ac?.state === 'suspended') await ac.resume();
        await src.play(); if (bgmEl) bgmEl.play();
        await new Promise(done => {
          const tick = () => {
            frame(out, ox, g, src.currentTime, src);
            bar.style.width = clamp((src.currentTime - S.start) / (S.end - S.start) * 100, 0, 100) + '%';
            if (src.currentTime >= S.end || src.ended) return done();
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
        src.pause(); if (bgmEl) bgmEl.pause();
        await new Promise(r => { rec.onstop = r; rec.stop(); });
        try { ac?.close(); } catch (e) {}
        const type = (mime || 'video/webm').split(';')[0], blob = new Blob(chunks, { type });
        const ext = type.includes('mp4') ? '.mp4' : '.webm';
        d.close(); URL.revokeObjectURL(url);
        resolve({ file: new File([blob], file.name.replace(/\.[^.]+$/, '') + '-편집' + ext, { type }), frames });
      }
      d.addEventListener('cancel', e => { e.preventDefault(); v.pause(); d.close(); resolve({ file: null, frames }); }, { once: true });
      drawPanel();
    });
  }

  window.FamilyEditor = { photo, video };
})();
