// 글쓰기 편집기: 네이버 블로그 + 다음 카페 느낌 (글자 꾸미기, 사진·콜라주·슬라이드, 동영상, 인용구, 구분선, 장소, 표, 체크리스트, 투표, 스티커, 말머리, 공지, 임시저장)
// window.FamilyWriter.open({ post, boards, naverSearch }) -> Promise<{ title, board, pin, html, files } | null>
// window.FamilyWriter.sanitize(html) -> 안전한 HTML
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9);

  // ---- 저장·표시 전에 꼭 거치는 정리기 (허용한 태그·속성만 남겨요) ----
  const TAGS = new Set(['P', 'DIV', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'SPAN', 'H2', 'H3', 'BLOCKQUOTE', 'HR', 'UL', 'OL', 'LI', 'A', 'IMG', 'VIDEO', 'FIGURE', 'FIGCAPTION', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH', 'FONT', 'SMALL']);
  const ATTRS = { A: ['href'], IMG: ['data-path', 'data-pend', 'alt'], VIDEO: ['data-path', 'data-pend'], TD: ['colspan', 'rowspan'], TH: ['colspan', 'rowspan'], DIV: ['data-poll', 'data-q', 'data-opts'], FONT: ['color', 'size'] };
  const STYLE_OK = /^(color|background-color|text-align|font-size|font-weight|font-style|text-decoration(-line)?)$/;
  function sanitize(html) {
    const doc = new DOMParser().parseFromString('<div>' + (html || '') + '</div>', 'text/html'), root = doc.body.firstChild;
    (function walk(n) {
      for (const c of [...n.childNodes]) {
        if (c.nodeType === 3) continue;
        if (c.nodeType !== 1 || !TAGS.has(c.tagName)) { if (c.nodeType === 1 && !['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE'].includes(c.tagName)) { walk(c); c.replaceWith(...c.childNodes); } else c.remove(); continue; }
        for (const at of [...c.attributes]) {
          const nm = at.name.toLowerCase(), ok = (ATTRS[c.tagName] || []).includes(nm);
          if (nm === 'class') { const cls = at.value.split(/\s+/).filter(x => /^w-[a-z0-9-]+$/.test(x)).join(' '); cls ? c.setAttribute('class', cls) : c.removeAttribute('class'); continue; }
          if (nm === 'style') { const st = at.value.split(';').map(s => s.split(':').map(x => x.trim())).filter(([k, v]) => k && v && STYLE_OK.test(k.toLowerCase()) && !/url\(|expression|javascript/i.test(v)).map(([k, v]) => k + ':' + v).join(';'); st ? c.setAttribute('style', st) : c.removeAttribute('style'); continue; }
          if (!ok) { c.removeAttribute(at.name); continue; }
          if (nm === 'href' && !/^https:\/\//i.test(at.value)) c.removeAttribute('href');
        }
        if (c.tagName === 'A') { c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener'); }
        walk(c);
      }
    })(root);
    return root.innerHTML;
  }

  const COLORS = ['#3e1a2f', '#6d3355', '#c0506e', '#ff5d7a', '#e08a2e', '#c9a227', '#3f9a5b', '#2f7fbf', '#6b55c8', '#8a8a8a'];
  const HILITES = ['#fde2e8', '#fff3c4', '#dff3e4', '#dcecfb', '#ece3fb', 'transparent'];
  const STICKERS = '😊 😍 🥰 😂 🤣 😎 🤗 😭 👍 👏 🙏 💪 ❤️ 💕 💖 🌸 🌷 🌼 ✨ ⭐ 🎉 🎂 🎁 🎈 🍀 ☀️ 🌈 🐶 🐾 🍰 🍜 🍖 ☕ 🏖️ ⛰️ ✈️ 🚗 📍 📸 🎀 👵 👨 👩 🧒 💐'.split(' ');

  function open({ post = null, boards = [], naverSearch = null } = {}) {
    return new Promise(resolve => {
      let d = $('#wrDlg'); if (!d) { d = document.createElement('dialog'); d.id = 'wrDlg'; d.className = 'wr'; document.body.appendChild(d); }
      const files = []; // 새로 넣은 파일 (data-pend 번호)
      const DKEY = 'familyHome.draft';
      d.innerHTML = `<div class="wr-top"><button type="button" class="ghost small" data-w="close">닫기</button><b>${post ? '글 고치기' : '글쓰기'}</b><div class="row" style="gap:6px"><span class="wr-saved" id="wrSaved"></span><button type="button" class="small" data-w="save">올리기</button></div></div>
        <div class="wr-bar" role="toolbar" aria-label="꾸미기">
          <button type="button" data-w="photo" title="사진">🖼️<span>사진</span></button><button type="button" data-w="video" title="동영상">🎬<span>동영상</span></button>
          <button type="button" data-w="sticker" title="스티커">😊<span>스티커</span></button><button type="button" data-w="quote" title="인용구">❝<span>인용구</span></button>
          <button type="button" data-w="line" title="구분선">―<span>구분선</span></button><button type="button" data-w="place" title="장소">📍<span>장소</span></button>
          <button type="button" data-w="link" title="링크">🔗<span>링크</span></button><button type="button" data-w="table" title="표">▦<span>표</span></button>
          <button type="button" data-w="check" title="체크리스트">☑<span>체크</span></button><button type="button" data-w="poll" title="투표">📊<span>투표</span></button>
        </div>
        <div class="wr-bar wr-fmt" role="toolbar" aria-label="글자">
          <select data-wf="size" aria-label="글자 크기"><option value="">본문</option><option value="h2">큰 제목</option><option value="h3">소제목</option><option value="small">작게</option><option value="big">크게</option></select>
          <button type="button" data-cmd="bold" title="굵게"><b>B</b></button><button type="button" data-cmd="italic" title="기울임"><i>I</i></button><button type="button" data-cmd="underline" title="밑줄"><u>U</u></button><button type="button" data-cmd="strikeThrough" title="취소선"><s>S</s></button>
          <button type="button" data-w="color" title="글자색"><span style="border-bottom:3px solid #c0506e">가</span></button><button type="button" data-w="hilite" title="형광펜"><span style="background:#fff3c4;padding:0 3px">가</span></button>
          <button type="button" data-cmd="justifyLeft" title="왼쪽 정렬">⇤</button><button type="button" data-cmd="justifyCenter" title="가운데 정렬">↔</button><button type="button" data-cmd="justifyRight" title="오른쪽 정렬">⇥</button>
          <button type="button" data-cmd="insertUnorderedList" title="글머리 목록">•≡</button><button type="button" data-cmd="insertOrderedList" title="번호 목록">1≡</button>
          <button type="button" data-cmd="undo" title="되돌리기">↶</button><button type="button" data-cmd="redo" title="다시">↷</button>
        </div>
        <div class="wr-pop" id="wrPop" hidden></div>
        <div class="wr-body">
          <div class="wr-meta"><select id="wrBoard" aria-label="말머리">${boards.map(b => `<option${post?.board === b ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select><label class="wr-pin"><input type="checkbox" id="wrPin"${post?.pin ? ' checked' : ''}> 공지로 올리기</label></div>
          <input id="wrTitle" class="wr-title" placeholder="제목" maxlength="80" value="${esc(post?.title || '')}">
          <div id="wrEd" class="wr-ed w-doc" contenteditable="true" data-ph="오늘 이야기를 들려주세요. 위의 사진, 스티커, 인용구 버튼으로 꾸밀 수 있어요."></div>
        </div>
        <input type="file" id="wrFileP" accept="image/*" multiple hidden><input type="file" id="wrFileV" accept="video/*" hidden>`;
      const ed = $('#wrEd', d), pop = $('#wrPop', d);
      ed.innerHTML = sanitize(post?.html || '');
      // 고칠 때: 저장된 사진 보여 주기
      ed.querySelectorAll('img[data-path],video[data-path]').forEach(el => { const u = window.FamilyMediaUrl?.(el.dataset.path); if (u) el.src = u; });
      if (!post) { try { const dr = JSON.parse(localStorage.getItem(DKEY) || 'null'); if (dr && (dr.html || dr.title) && !/data-pend/.test(dr.html)) { pop.hidden = false; pop.innerHTML = `<p>쓰다 만 글이 있어요 (${esc(dr.at)}). 이어서 쓸까요?</p><div class="row"><button type="button" class="small" data-w="restore">이어 쓰기</button><button type="button" class="ghost small" data-w="drop">새로 쓰기</button></div>`; pop._draft = dr; } } catch (e) {} }
      d.showModal();
      // 커서 위치 기억
      let range = null;
      const keep = () => { const s = getSelection(); if (s.rangeCount && ed.contains(s.anchorNode)) range = s.getRangeAt(0).cloneRange(); };
      document.addEventListener('selectionchange', keep);
      const restore = () => { ed.focus(); if (range) { const s = getSelection(); s.removeAllRanges(); s.addRange(range); } else { const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } };
      const insert = html => { restore(); document.execCommand('insertHTML', false, html + '<p><br></p>'); keep(); autosave(); };
      const cmd = (c, v) => { restore(); document.execCommand('styleWithCSS', false, true); document.execCommand(c, false, v ?? null); keep(); autosave(); };
      // 임시저장
      let tmr = 0; const autosave = () => { if (post) return; clearTimeout(tmr); tmr = setTimeout(() => { if (/data-pend/.test(ed.innerHTML)) { $('#wrSaved').textContent = ''; return; } localStorage.setItem(DKEY, JSON.stringify({ title: $('#wrTitle').value, html: ed.innerHTML, board: $('#wrBoard').value, at: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) })); $('#wrSaved').textContent = '임시저장됨'; }, 1200); };
      ed.addEventListener('input', autosave); $('#wrTitle').addEventListener('input', autosave);
      // 붙여넣기는 글자만
      ed.addEventListener('paste', e => { e.preventDefault(); const t = (e.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, t); });
      // 체크리스트 누르면 체크
      ed.addEventListener('click', e => { const li = e.target.closest('.w-check li'); if (li && e.offsetX < 28) { li.classList.toggle('w-done'); autosave(); } });

      const showPop = (html, onClick) => { pop.hidden = false; pop.innerHTML = html + `<button type="button" class="ghost small wr-x" data-w="popclose" aria-label="닫기">✕</button>`; pop._on = onClick; const f = pop.querySelector('input'); f && f.focus(); };
      const hidePop = () => { pop.hidden = true; pop.innerHTML = ''; pop._on = null; };

      function addMedia(list, kind) {
        if (!list.length) return;
        const idx = list.map(f => (files.push(f), files.length - 1));
        const tag = i => kind === 'video' ? `<video data-pend="${i}" controls playsinline src="${URL.createObjectURL(files[i])}"></video>` : `<img data-pend="${i}" alt="" src="${URL.createObjectURL(files[i])}">`;
        if (kind === 'video' || idx.length === 1) { insert(`<figure class="w-fig">${tag(idx[0])}<figcaption>사진 설명을 적어 주세요</figcaption></figure>`); return; }
        showPop(`<p>사진 ${idx.length}장을 어떻게 보여 줄까요?</p><div class="row"><button type="button" class="small" data-lay="collage">콜라주 (바둑판)</button><button type="button" class="small" data-lay="slide">슬라이드 (옆으로 넘기기)</button><button type="button" class="small ghost" data-lay="each">한 장씩 크게</button></div>`, b => {
          const lay = b.dataset.lay; if (!lay) return; hidePop();
          if (lay === 'each') insert(idx.map(i => `<figure class="w-fig">${tag(i)}</figure>`).join(''));
          else insert(`<div class="${lay === 'slide' ? 'w-slide' : 'w-collage w-c' + Math.min(idx.length, 4)}">${idx.map(tag).join('')}</div>`);
        });
      }
      $('#wrFileP', d).onchange = async e => {
        let list = [...e.target.files]; e.target.value = '';
        if (window.FamilyEditor && list.length === 1) { const ok = await new Promise(r => showPop(`<p>사진을 편집할까요?</p><div class="row"><button type="button" class="small" data-yes="1">편집하기</button><button type="button" class="small ghost" data-yes="0">그대로 넣기</button></div>`, b => b.dataset.yes != null && r(b.dataset.yes === '1'))); hidePop(); if (ok) { const nf = await FamilyEditor.photo(list[0]); if (nf) list = [nf]; } }
        addMedia(list, 'image');
      };
      $('#wrFileV', d).onchange = async e => {
        let f = e.target.files[0]; e.target.value = ''; if (!f) return;
        if (f.size > (window.FAMILY_MAX_VIDEO_MB || 50) * 1048576) { showPop(`<p>동영상이 ${window.FAMILY_MAX_VIDEO_MB || 50}MB보다 커요. 편집기에서 짧게 자르면 올릴 수 있어요.</p><div class="row"><button type="button" class="small" data-cut="1">잘라서 넣기</button></div>`, async b => { if (!b.dataset.cut) return; hidePop(); const r = await FamilyEditor.video(f); if (r.file) addMedia([r.file], 'video'); if (r.frames?.length) addMedia(r.frames, 'image'); }); return; }
        addMedia([f], 'video');
      };

      d.addEventListener('change', e => { if (e.target.dataset.wf === 'size') { const v = e.target.value; e.target.value = ''; if (v === 'h2' || v === 'h3') cmd('formatBlock', v); else if (v === 'small') cmd('fontSize', '2'); else if (v === 'big') cmd('fontSize', '5'); else cmd('formatBlock', 'p'); } });
      d.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b || !d.contains(b)) return;
        if (pop._on && pop.contains(b) && !b.dataset.w) return pop._on(b);
        const w = b.dataset.w, c = b.dataset.cmd;
        if (c) return cmd(c);
        if (w === 'popclose') return hidePop();
        if (w === 'restore') { const dr = pop._draft; $('#wrTitle').value = dr.title || ''; ed.innerHTML = sanitize(dr.html || ''); if (dr.board) $('#wrBoard').value = dr.board; return hidePop(); }
        if (w === 'drop') { localStorage.removeItem(DKEY); return hidePop(); }
        if (w === 'close') { if ((ed.textContent.trim() || files.length) && !post) { showPop('<p>닫을까요? 쓰던 글은 임시저장돼 있어요 (사진 제외).</p><div class="row"><button type="button" class="small" data-closeyes="1">닫기</button></div>', bb => { if (bb.dataset.closeyes) finish(null); }); return; } return finish(null); }
        if (w === 'save') {
          const title = $('#wrTitle').value.trim(); if (!title) { showPop('<p>제목을 적어 주세요.</p>', () => {}); $('#wrTitle').focus(); return; }
          ed.querySelectorAll('img[data-pend],video[data-pend]').forEach(el => el.removeAttribute('src'));
          ed.querySelectorAll('img[data-path],video[data-path]').forEach(el => el.removeAttribute('src'));
          const html = sanitize(ed.innerHTML);
          if (!post) localStorage.removeItem(DKEY);
          return finish({ title, board: $('#wrBoard').value, pin: $('#wrPin').checked, html, files });
        }
        if (w === 'photo') return $('#wrFileP', d).click();
        if (w === 'video') return $('#wrFileV', d).click();
        if (w === 'sticker') return showPop(`<div class="wr-stk">${STICKERS.map(s => `<button type="button" data-stk="${s}">${s}</button>`).join('')}</div>`, bb => { if (bb.dataset.stk) { insertInline(`<span class="w-stk">${bb.dataset.stk}</span>&nbsp;`); } });
        if (w === 'quote') return showPop(`<p>인용구 모양</p><div class="row"><button type="button" class="small ghost" data-q="w-q1">❝ 따옴표</button><button type="button" class="small ghost" data-q="w-q2">│ 세로줄</button><button type="button" class="small ghost" data-q="w-q3">▢ 상자</button><button type="button" class="small ghost" data-q="w-q4">💬 말풍선</button></div>`, bb => { if (bb.dataset.q) { hidePop(); const sel = getSelection().toString(); insert(`<blockquote class="${bb.dataset.q}">${esc(sel) || '인용할 내용을 적어 주세요'}</blockquote>`); } });
        if (w === 'line') return showPop(`<p>구분선 모양</p><div class="row">${[['w-hr1', '──────'], ['w-hr2', '- - - - -'], ['w-hr3', '✿ ❀ ✿'], ['w-hr4', '♡ ♡ ♡'], ['w-hr5', '· · · · ·'], ['w-hr6', '✦ ✧ ✦']].map(([k, l]) => `<button type="button" class="small ghost" data-hr="${k}">${l}</button>`).join('')}</div>`, bb => { if (bb.dataset.hr) { hidePop(); insert(['w-hr1', 'w-hr2'].includes(bb.dataset.hr) ? `<hr class="${bb.dataset.hr}">` : `<div class="${bb.dataset.hr} w-hrd">${bb.textContent}</div>`); } });
        if (w === 'link') return showPop(`<p>링크 넣기</p><input class="wr-in" id="wrLinkU" placeholder="https://..."><input class="wr-in" id="wrLinkT" placeholder="보여 줄 글자 (선택)"><div class="row"><button type="button" class="small" data-ok="1">넣기</button></div>`, bb => { if (!bb.dataset.ok) return; const u = $('#wrLinkU').value.trim(); if (!/^https:\/\//.test(u)) { $('#wrLinkU').value = ''; $('#wrLinkU').placeholder = 'https:// 로 시작하는 주소만 돼요'; return; } const t = $('#wrLinkT').value.trim() || u; hidePop(); insertInline(`<a href="${esc(u)}">${esc(t)}</a>&nbsp;`); });
        if (w === 'table') return showPop(`<p>표 크기</p><div class="row">${[[2, 2], [3, 2], [3, 3], [4, 3], [2, 4]].map(([c2, r2]) => `<button type="button" class="small ghost" data-tb="${c2}x${r2}">${c2}칸 × ${r2}줄</button>`).join('')}</div>`, bb => { if (!bb.dataset.tb) return; hidePop(); const [cc, rr] = bb.dataset.tb.split('x').map(Number); insert(`<table class="w-tbl"><tbody>${Array.from({ length: rr }, (_, r) => `<tr>${Array.from({ length: cc }, () => r ? '<td>&nbsp;</td>' : '<th>제목</th>').join('')}</tr>`).join('')}</tbody></table>`); });
        if (w === 'check') return insert(`<ul class="w-check"><li>할 일 1</li><li>할 일 2</li></ul>`);
        if (w === 'poll') return showPop(`<p>투표 만들기</p><input class="wr-in" id="wrPq" placeholder="질문 (예: 설날 메뉴 뭐 먹을까?)"><textarea class="wr-in" id="wrPo" rows="3" placeholder="보기를 한 줄에 하나씩 (예: 갈비찜)"></textarea><div class="row"><button type="button" class="small" data-ok="1">넣기</button></div>`, bb => { if (!bb.dataset.ok) return; const q = $('#wrPq').value.trim(), opts = $('#wrPo').value.split('\n').map(s => s.trim().replace(/\|/g, '/')).filter(Boolean).slice(0, 8); if (!q || opts.length < 2) { $('#wrPq').placeholder = '질문과 보기 2개 이상을 적어 주세요'; return; } hidePop(); insert(`<div class="w-poll" data-poll="${uid()}" data-q="${esc(q)}" data-opts="${esc(opts.join('|'))}">📊 투표: ${esc(q)}</div>`); });
        if (w === 'place') return showPop(`<p>장소 넣기</p><div class="row" style="flex-wrap:nowrap"><input class="wr-in" id="wrPl" placeholder="가게·장소 이름 (지역 같이 적으면 정확해요)"><button type="button" class="small" data-find="1">찾기</button></div><div id="wrPlRes"></div>`, async bb => {
          if (bb.dataset.find) { const q = $('#wrPl').value.trim(); if (!q) return; const box = $('#wrPlRes'); box.innerHTML = '<p>찾는 중…</p>'; let items = []; try { items = naverSearch ? await naverSearch(q) : []; } catch (err) { items = []; }
            box._items = items; box.innerHTML = (items.length ? items.map((it, i) => `<button type="button" class="wr-pl" data-pi="${i}"><b>${esc(it.name)}</b><small>${esc(it.category)} · ${esc(it.road || it.address)}</small></button>`).join('') : '') + `<button type="button" class="wr-pl" data-pi="-1"><b>${esc(q)}</b><small>이 이름으로 네이버지도 링크만 넣기</small></button>`; return; }
          if (bb.dataset.pi != null) { const box = $('#wrPlRes'), i = +bb.dataset.pi, it = i >= 0 ? box._items[i] : { name: $('#wrPl').value.trim(), category: '', road: '' }; hidePop();
            insert(`<div class="w-place"><b>📍 ${esc(it.name)}</b>${it.category ? `<span>${esc(it.category)}</span>` : ''}${it.road || it.address ? `<span>${esc(it.road || it.address)}</span>` : ''}<a href="https://map.naver.com/p/search/${encodeURIComponent(it.name + ' ' + (it.road || it.address || '').split(' ').slice(0, 2).join(' '))}">네이버지도에서 보기</a></div>`); }
        });
        if (w === 'color') return showPop(`<div class="row">${COLORS.map(c2 => `<button type="button" class="wr-sw" data-col="${c2}" style="background:${c2}" aria-label="글자색"></button>`).join('')}</div>`, bb => { if (bb.dataset.col) { hidePop(); cmd('foreColor', bb.dataset.col); } });
        if (w === 'hilite') return showPop(`<div class="row">${HILITES.map(c2 => `<button type="button" class="wr-sw" data-hl="${c2}" style="background:${c2 === 'transparent' ? 'linear-gradient(135deg,#fff 45%,#c0506e 50%,#fff 55%)' : c2}" aria-label="형광펜 색"></button>`).join('')}</div>`, bb => { if (bb.dataset.hl) { hidePop(); cmd('hiliteColor', bb.dataset.hl); } });
      });
      const insertInline = html => { restore(); document.execCommand('insertHTML', false, html); keep(); autosave(); };
      function finish(v) { document.removeEventListener('selectionchange', keep); d.close(); resolve(v); }
      d.addEventListener('cancel', e => { e.preventDefault(); finish(null); }, { once: true });
      setTimeout(() => (post ? ed : $('#wrTitle')).focus(), 50);
    });
  }
  window.FamilyWriter = { open, sanitize };
})();
