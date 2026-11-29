// Ender Qizcha — Instagram sahifasi: profil, postlar, kommentlar va jonli like soni.
(() => {
  const $ = s => document.querySelector(s);
  const grid = $('#igGrid'), status = $('#igStatus'), modal = $('.ig-modal');
  const fmt = n => n == null ? '—' : n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.0', '') + ' mln' : n >= 1e5 ? Math.round(n / 1e3) + ' ming' : n.toLocaleString('ru-RU').replace(/,/g, ' ');
  const ago = iso => {
    const s = (Date.now() - new Date(iso)) / 1000;
    if (!(s >= 0)) return '';
    for (const [n, u] of [[31536000, 'yil'], [2592000, 'oy'], [604800, 'hafta'], [86400, 'kun'], [3600, 'soat'], [60, 'daqiqa']]) if (s >= n) return Math.floor(s / n) + ' ' + u;
    return 'hozirgina';
  };
  const dateUz = iso => { const d = new Date(iso), m = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']; return d.getDate() + '-' + m[d.getMonth()] + ', ' + d.getFullYear(); };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const svg = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const ICON = {
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.5 3 4.8 6.6 4.8c2.1 0 3.6 1.2 5.4 3.1 1.8-1.9 3.3-3.1 5.4-3.1 3.6 0 5.7 3.7 4.2 7C19.5 16.4 12 21 12 21z"/></svg>',
    bubble: '<svg viewBox="0 0 24 24"><path d="M12 3.5c5 0 9 3.5 9 8s-4 8-9 8c-1.2 0-2.4-.2-3.5-.6L3.6 20.5l1.6-4.1C3.8 15 3 13.3 3 11.5c0-4.5 4-8 9-8z"/></svg>',
    reel: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="#fff" stroke-width="2"/><path d="M10 8.5v7l6-3.5z" fill="#fff"/></svg>',
    album: '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="13" height="13" rx="3" fill="#fff"/><path d="M4 16V6a2 2 0 0 1 2-2h10" fill="none" stroke="#fff" stroke-width="2"/></svg>'
  };

  let posts = [], filter = 'all', current = null, slide = 0;
  const byId = new Map();

  // ---------- Profil ----------
  function setProfile(p) {
    if (!p) return;
    if (p.avatar) { $('#igAvatar').src = p.avatar; $('#igMini').src = p.avatar; }
    if (p.username) { $('#igUser').textContent = p.username; $('#igMiniUser').textContent = p.username; }
    $('#igName').textContent = p.name || 'Ender Qizcha';
    $('#igBio').textContent = p.bio || '';
    if (p.links) { const box = $('#igLinks'); box.replaceChildren(...p.links.map(l => { const a = el('a', '', l.label); a.href = l.url; a.target = '_blank'; a.rel = 'noopener'; a.prepend(svg('<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>')); return a; })); }
    setCount('#igPosts', p.posts); setCount('#igFollowers', p.followers); setCount('#igFollows', p.follows);
  }
  function setCount(sel, n) {
    const b = $(sel); if (!b || n == null) return;
    const prev = Number(b.dataset.n);
    b.textContent = fmt(n); b.dataset.n = n;
    if (!Number.isNaN(prev) && b.dataset.n !== '' && prev !== n) bump(b, n - prev);
  }
  function bump(node, diff) {
    node.classList.remove('bumped'); void node.offsetWidth; node.classList.add('bumped');
    if (diff > 0) { const t = el('span', 'ig-plus', '+' + diff); node.parentElement.append(t); setTimeout(() => t.remove(), 1400); }
  }

  // ---------- Postlar to‘ri ----------
  function tile(p) {
    const a = el('a', 'ig-tile'); a.href = p.permalink || '#'; a.dataset.id = p.id;
    a.setAttribute('aria-label', (p.type === 'VIDEO' ? 'Reels' : 'Post') + ': ' + (p.caption || '').slice(0, 80));
    const img = el('img'); img.loading = 'lazy'; img.alt = ''; img.src = p.thumb || '/avatar.jpg';
    img.onerror = () => { img.src = '/avatar.jpg'; };
    a.append(img);
    if (p.type === 'VIDEO') a.append(Object.assign(el('i', 'ig-kind'), { innerHTML: ICON.reel }));
    if (p.type === 'CAROUSEL_ALBUM') a.append(Object.assign(el('i', 'ig-kind'), { innerHTML: ICON.album }));
    const ov = el('span', 'ig-over');
    const l = el('span', 'ig-o'); l.append(svg(ICON.heart), el('b', 'n-likes', fmt(p.likes)));
    const c = el('span', 'ig-o'); c.append(svg(ICON.bubble), el('b', 'n-comments', fmt(p.comments)));
    ov.append(l, c); a.append(ov);
    return a;
  }
  let embedMode = false;
  function embedCard(p, big) {
    const card = el('div', big ? 'ig-embed-card big' : 'ig-embed-card'); card.dataset.id = p.id;
    const url = 'https://www.instagram.com/' + p.kind + '/' + p.code + '/';
    const bq = el('blockquote', 'instagram-media'); bq.dataset.instgrmPermalink = url + '?utm_source=ig_embed'; bq.dataset.instgrmVersion = '14';
    const a = el('span', 'ig-embed-fallback');
    a.append(Object.assign(el('i'), { innerHTML: p.type === 'VIDEO' ? ICON.reel : ICON.album }), el('span', '', p.type === 'VIDEO' ? 'Reels yuklanmoqda…' : 'Post yuklanmoqda…'));
    bq.append(a);
    const frame = el('div', 'ig-embed-frame'); frame.append(bq);
    // Sarlavha va pastki havolalar ustidagi shaffof qatlam — bosilganda Instagram’ga o‘tib ketmaydi.
    const top = el('button', 'ig-shield top'), bottom = el('button', 'ig-shield bottom');
    top.type = bottom.type = 'button'; top.setAttribute('aria-label', 'Postni kattaroq ochish'); bottom.setAttribute('aria-label', 'Postni kattaroq ochish');
    if (big) { top.tabIndex = bottom.tabIndex = -1; top.onclick = bottom.onclick = e => e.preventDefault(); }
    else top.onclick = bottom.onclick = () => openEmbed(p);
    frame.append(top, bottom);
    const badge = el('span', 'ig-badge'); badge.append(Object.assign(el('i'), { innerHTML: p.type === 'VIDEO' ? ICON.reel : ICON.album }), el('b', '', p.type === 'VIDEO' ? 'Reels' : 'Post'));
    card.append(badge, frame);
    if (!big) { const open = el('button', 'ig-expand'); open.type = 'button'; open.setAttribute('aria-label', 'Kattaroq ochish'); open.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; open.onclick = () => openEmbed(p); card.append(open); }
    return card;
  }
  const embedDlg = document.querySelector('.ig-embed-modal');
  let embedScroll = 0;
  function openEmbed(p) {
    if (!embedDlg || typeof embedDlg.showModal !== 'function') return;
    embedScroll = scrollY;
    const box = embedDlg.querySelector('.ig-embed-slot');
    box.replaceChildren(embedCard(p, true));
    embedDlg.showModal();
    window.instgrm?.Embeds.process();
  }
  if (embedDlg) {
    embedDlg.querySelector('.ig-embed-x').onclick = () => embedDlg.close();
    embedDlg.addEventListener('click', e => { if (e.target === embedDlg) embedDlg.close(); });
    embedDlg.addEventListener('close', () => { embedDlg.querySelector('.ig-embed-slot').replaceChildren(); const y = embedScroll; scrollTo({ top: y, behavior: 'instant' }); });
  }
  function loadEmbedScript() {
    if (window.instgrm) { window.instgrm.Embeds.process(); return; }
    if (document.getElementById('igEmbedJs')) return;
    const sc = document.createElement('script'); sc.id = 'igEmbedJs'; sc.async = true; sc.src = 'https://www.instagram.com/embed.js';
    sc.onload = () => window.instgrm?.Embeds.process();
    document.body.append(sc);
  }
  function renderGrid() {
    const list = posts.filter(p => filter === 'all' || (filter === 'VIDEO' ? p.type === 'VIDEO' : p.type !== 'VIDEO'));
    grid.classList.toggle('embeds', embedMode);
    if (embedMode) { grid.replaceChildren(...list.map(embedCard)); if (!list.length) grid.append(el('p', 'ig-empty', 'Bu bo‘limda hozircha post yo‘q.')); loadEmbedScript(); return; }
    grid.replaceChildren(...list.map(tile));
    if (!list.length && posts.length) grid.append(el('p', 'ig-empty', 'Bu bo‘limda hozircha post yo‘q.'));
    reveal();
  }
  function reveal() {
    const tiles = [...grid.querySelectorAll('.ig-tile')];
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => {
      let i = 0;
      for (const e of es) if (e.isIntersecting) { e.target.style.setProperty('--d', (i++ % 6) * 60 + 'ms'); e.target.classList.add('in'); io.unobserve(e.target); }
    }, { threshold: .1 });
    tiles.forEach(t => io.observe(t));
  }
  document.querySelectorAll('.ig-tabs button').forEach(b => b.onclick = () => {
    filter = b.dataset.filter;
    document.querySelectorAll('.ig-tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    renderGrid();
  });
  grid.addEventListener('pointerdown', e => { const t = e.target.closest('.ig-tile'); if (t) { t.classList.remove('pressed'); void t.offsetWidth; t.classList.add('pressed'); } });
  grid.addEventListener('click', e => {
    const t = e.target.closest('.ig-tile'); if (!t || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); openPost(byId.get(t.dataset.id));
  });

  // ---------- Post oynasi ----------
  let savedScroll = 0;
  function mediaNode(m) {
    if (m.type === 'VIDEO') {
      const v = el('video'); v.src = m.url; v.poster = m.thumb || ''; v.controls = true; v.playsInline = true; v.autoplay = true; v.loop = true; v.preload = 'metadata';
      return v;
    }
    const i = el('img'); i.src = m.url || m.thumb; i.alt = ''; return i;
  }
  function showSlide() {
    const box = $('#igMedia'), p = current;
    const items = p.children?.length ? p.children : [p];
    slide = (slide + items.length) % items.length;
    box.replaceChildren(mediaNode(items[slide]));
    if (items.length > 1) {
      const prev = el('button', 'ig-nav prev', '‹'), next = el('button', 'ig-nav next', '›');
      prev.type = next.type = 'button'; prev.setAttribute('aria-label', 'Oldingi'); next.setAttribute('aria-label', 'Keyingi');
      prev.onclick = () => { slide--; showSlide(); }; next.onclick = () => { slide++; showSlide(); };
      const dots = el('div', 'ig-dots'); items.forEach((_, i) => dots.append(el('i', i === slide ? 'on' : '')));
      box.append(prev, next, dots);
    }
  }
  function comment(c, isReply) {
    const row = el('div', isReply ? 'ig-c reply' : 'ig-c');
    const av = el('span', 'ig-c-av', (c.username || '?')[0].toUpperCase());
    av.style.setProperty('--h', [...(c.username || 'x')].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 360);
    const body = el('div', 'ig-c-body');
    const line = el('p');
    const u = el('a', 'ig-c-user', c.username); u.href = 'https://www.instagram.com/' + encodeURIComponent(c.username) + '/'; u.target = '_blank'; u.rel = 'noopener';
    line.append(u, document.createTextNode(' ' + c.text));
    const meta = el('small', '', ago(c.timestamp) + (c.like_count ? ' · ' + fmt(c.like_count) + ' ta like' : ''));
    body.append(line, meta);
    if (!isReply && c.replies?.length) {
      const more = el('button', 'ig-replies', 'Javoblarni ko‘rish (' + c.replies.length + ')'); more.type = 'button';
      const box = el('div', 'ig-reply-box'); box.hidden = true;
      c.replies.forEach(r => box.append(comment(r, true)));
      more.onclick = () => { box.hidden = !box.hidden; more.textContent = box.hidden ? 'Javoblarni ko‘rish (' + c.replies.length + ')' : 'Javoblarni yashirish'; };
      body.append(more, box);
    }
    row.append(av, body);
    return row;
  }
  function fillThread(p) {
    const th = $('#igThread'); th.replaceChildren();
    if (p.caption) {
      const cap = comment({ username: $('#igMiniUser').textContent, text: p.caption, timestamp: p.timestamp }, false);
      cap.classList.add('caption'); th.append(cap);
    }
    const list = p.commentList || [];
    if (!list.length) th.append(el('p', 'ig-nocomments', p.comments ? 'Kommentlar yuklanmoqda…' : 'Hali komment yo‘q.'));
    list.forEach(c => th.append(comment(c)));
  }
  function fillCounts(p) {
    const likes = $('#igLikes'), prev = Number(likes.dataset.n);
    likes.textContent = p.likes == null ? 'yashirin' : fmt(p.likes); likes.dataset.n = p.likes ?? '';
    if (p.likes != null && !Number.isNaN(prev) && prev !== p.likes && likes.dataset.id === p.id) bump(likes, p.likes - prev);
    likes.dataset.id = p.id;
    $('#igComments').textContent = fmt(p.comments);
    $('#igRepostWrap').hidden = p.reposts == null;
    $('#igReposts').textContent = fmt(p.reposts);
  }
  function openPost(p) {
    if (!p || typeof modal.showModal !== 'function') { if (p?.permalink) open(p.permalink, '_blank', 'noopener'); return; }
    current = p; slide = 0; savedScroll = scrollY;
    showSlide(); fillThread(p); fillCounts(p);
    $('#igDate').textContent = dateUz(p.timestamp);
    $('#igPermalink').href = p.permalink;
    modal.showModal();
  }
  function closePost() { modal.close(); }
  modal.querySelector('.ig-close').onclick = closePost;
  modal.addEventListener('click', e => { if (e.target === modal) closePost(); });
  modal.addEventListener('close', () => {
    $('#igMedia').replaceChildren(); current = null; // video to‘xtaydi
    const y = savedScroll; scrollTo({ top: y, behavior: 'instant' }); requestAnimationFrame(() => scrollTo({ top: y, behavior: 'instant' }));
  });
  addEventListener('keydown', e => { if (!modal.open || !current?.children?.length) return; if (e.key === 'ArrowLeft') { slide--; showSlide(); } if (e.key === 'ArrowRight') { slide++; showSlide(); } });

  // ---------- Storylar ----------
  const storyDlg = $('.ig-story');
  let stories = [], sIdx = 0, sTimer = 0, sStart = 0, sDur = 5000, sRaf = 0;
  function renderStories(list, profile) {
    const row = $('#igStories'); row.replaceChildren();
    const ring = (label, thumb, onClick, href) => {
      const b = el(href ? 'a' : 'button', 'ig-ring'); if (href) { b.href = href; b.target = '_blank'; b.rel = 'noopener'; } else { b.type = 'button'; b.onclick = onClick; }
      const im = el('img'); im.src = thumb; im.alt = ''; im.onerror = () => { im.src = '/avatar.jpg'; };
      b.append(el('span', 'ig-ring-img'), el('small', '', label)); b.firstChild.append(im); return b;
    };
    if (list?.length) {
      stories = list;
      row.append(ring('Storylar', $('#igAvatar').src, () => openStory(0)));
      list.forEach((st, i) => row.append(ring(ago(st.timestamp) + ' oldin', st.thumb, () => openStory(i))));
    } else {
      row.append(ring('Storylar', $('#igAvatar').src, null, 'https://www.instagram.com/stories/' + (profile?.username || 'ender_qizcha_uz') + '/'));
    }
  }
  function openStory(i) {
    if (typeof storyDlg.showModal !== 'function') return;
    sIdx = i; if (!storyDlg.open) storyDlg.showModal(); playStory();
  }
  function playStory() {
    cancelAnimationFrame(sRaf); clearTimeout(sTimer);
    if (sIdx < 0) sIdx = 0;
    if (sIdx >= stories.length) { storyDlg.close(); return; }
    const st = stories[sIdx], box = $('#igStoryMedia');
    $('#igStoryAv').src = $('#igAvatar').src; $('#igStoryUser').textContent = $('#igUser').textContent; $('#igStoryTime').textContent = ago(st.timestamp);
    const bars = $('#igStoryBars'); bars.replaceChildren(...stories.map((_, k) => { const b = el('i'); const f = el('b'); f.style.width = k < sIdx ? '100%' : '0%'; b.append(f); return b; }));
    let node;
    if (st.type === 'VIDEO') { node = el('video'); node.src = st.url; node.playsInline = true; node.autoplay = true; node.muted = false; node.onloadedmetadata = () => { sDur = (node.duration || 15) * 1000; }; node.onended = () => { sIdx++; playStory(); }; }
    else { node = el('img'); node.src = st.url; node.alt = ''; sDur = 5000; }
    box.replaceChildren(node);
    sStart = performance.now();
    const fill = bars.children[sIdx].firstChild;
    const tick = now => { const k = Math.min(1, (now - sStart) / sDur); fill.style.width = k * 100 + '%'; if (k >= 1 && st.type !== 'VIDEO') { sIdx++; playStory(); return; } sRaf = requestAnimationFrame(tick); };
    sRaf = requestAnimationFrame(tick);
  }
  storyDlg.querySelector('.ig-story-x').onclick = () => storyDlg.close();
  storyDlg.querySelector('.ig-story-tap.prev').onclick = () => { sIdx--; playStory(); };
  storyDlg.querySelector('.ig-story-tap.next').onclick = () => { sIdx++; playStory(); };
  storyDlg.addEventListener('close', () => { cancelAnimationFrame(sRaf); $('#igStoryMedia').replaceChildren(); });

  // ---------- Ma'lumot yuklash ----------
  const FALLBACK = (() => { try { return JSON.parse($('#igFallback').textContent); } catch { return null; } })();
  function startEmbedMode(note) {
    if (!FALLBACK) return false;
    embedMode = true;
    setProfile(FALLBACK.profile);
    $('#igStories').replaceChildren();
    posts = FALLBACK.posts.map(p => ({ id: p.code, code: p.code, kind: p.type, type: p.type === 'reel' ? 'VIDEO' : 'IMAGE' }));
    renderGrid();
    status.replaceChildren();
    return true;
  }
  function setupCard(message) {
    grid.replaceChildren();
    const card = el('div', 'ig-setup');
    card.append(el('h2', '', 'Instagram ulanmagan'), el('p', '', message));
    const ol = el('ol');
    ['developers.facebook.com saytida ilova yarating va unga “Instagram” mahsulotini qo‘shing (Instagram API with Instagram Login).',
     'ender_qizcha_uz akkauntini (Creator yoki Business) ulab, instagram_business_basic ruxsati bilan uzoq muddatli access token oling.',
     'Loyiha papkasida .env fayl ochib, INSTAGRAM_TOKEN=tokeningiz qatorini yozing.',
     'Serverni qayta ishga tushiring: Ctrl+C, so‘ng npm run dev.'].forEach(t => ol.append(el('li', '', t)));
    const a = el('a', 'channel-link', null); a.href = 'https://www.instagram.com/ender_qizcha_uz/'; a.target = '_blank'; a.rel = 'noopener';
    a.append(el('span', '', 'Hozircha Instagram’da ko‘rish'));
    card.append(ol, a);
    grid.append(card);
  }
  async function loadFull() {
    try {
      const r = await fetch('/api/instagram'); const d = await r.json();
      if (!d.configured) { if (!startEmbedMode('Videolar Instagram’ning rasmiy pleyerida ko‘rsatilmoqda. Barcha post, storylar va jonli like uchun README’dagi tokenni sozlang.')) setupCard('Postlar, like va kommentlarni ko‘rsatish uchun Instagram tokenini bir marta sozlash kerak.'); return false; }
      if (d.error) throw Error(d.error);
      embedMode = false;
      setProfile({ ...d.profile, links: FALLBACK?.profile.links || [] });
      renderStories(d.stories, d.profile);
      const open = current?.id;
      posts = d.posts; byId.clear(); posts.forEach(p => byId.set(p.id, p));
      renderGrid();
      status.textContent = '';
      $('#igLive').hidden = false;
      if (open && byId.has(open) && modal.open) { current = byId.get(open); fillThread(current); fillCounts(current); }
      return true;
    } catch (e) {
      status.textContent = 'Instagram bilan bog‘lanib bo‘lmadi. Birozdan keyin qayta urinib ko‘riladi.';
      if (!posts.length && !startEmbedMode('Instagram API javob bermadi (' + (e.message || e) + '). Hozircha videolar rasmiy pleyerda ko‘rsatilmoqda.')) setupCard('Instagram javob bermadi: ' + (e.message || e) + '. Token muddati tugagan bo‘lishi mumkin.');
      return false;
    }
  }
  // Jonli: like, komment, repost va obunachilar soni har 15 soniyada yangilanadi.
  async function loadStats() {
    if (document.hidden || !posts.length || embedMode) return;
    try {
      const d = await (await fetch('/api/instagram/stats')).json();
      if (!d.configured || d.error) return;
      setCount('#igFollowers', d.followers); setCount('#igFollows', d.follows); setCount('#igPosts', d.posts);
      let newPosts = false, newComments = false;
      for (const s of d.media) {
        const p = byId.get(s.id); if (!p) { newPosts = true; continue; }
        if (s.comments !== p.comments) newComments = true;
        const changed = s.likes !== p.likes;
        Object.assign(p, { likes: s.likes, comments: s.comments, reposts: s.reposts });
        const t = grid.querySelector('.ig-tile[data-id="' + s.id + '"]');
        if (t) { const lb = t.querySelector('.n-likes'); lb.textContent = fmt(p.likes); t.querySelector('.n-comments').textContent = fmt(p.comments); if (changed) { t.classList.remove('liked'); void t.offsetWidth; t.classList.add('liked'); } }
        if (current?.id === s.id) fillCounts(p);
      }
      if (newPosts || newComments) loadFull();
    } catch {}
  }
  status.textContent = 'Instagram yuklanmoqda…';
  for (let i = 0; i < 9; i++) grid.append(el('div', 'ig-tile skeleton'));
  loadFull();
  setInterval(loadStats, 15000);
  setInterval(() => { if (!document.hidden && posts.length && !embedMode) loadFull(); }, 180000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadStats(); });
})();
