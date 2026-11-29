// --- Instagram (rasmiy Instagram API with Instagram Login) ---
// Token .env faylidagi INSTAGRAM_TOKEN dan olinadi. Instagram like bosganlar, obunachilar va
// repost qilganlar ro‘yxatini bermaydi — faqat ularning sonini beradi.
const IG_HOST = globalThis.process?.env?.INSTAGRAM_API_BASE || 'https://graph.instagram.com/v26.0';
const igState = { token: null, refreshedAt: 0, full: null, fullAt: 0, stats: null, statsAt: 0, comments: new Map(), pending: null };
const igToken = () => igState.token || globalThis.process?.env?.INSTAGRAM_TOKEN || '';

async function igGet(path, params = {}) {
  const u = new URL(path.startsWith('http') ? path : IG_HOST + path);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  if (!u.searchParams.has('access_token')) u.searchParams.set('access_token', igToken());
  const r = await fetch(u, { signal: AbortSignal.timeout(15000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) { const e = new Error(j.error?.message || 'Instagram ' + r.status); e.code = j.error?.code; throw e; }
  return j;
}
// Ba'zi maydonlar (masalan, reposts_count) hamma akkauntda bo‘lmasligi mumkin — qisqaroq ro‘yxat bilan qayta so‘raymiz.
async function igTry(path, fieldSets, extra = {}) {
  let last;
  for (const fields of fieldSets) { try { return await igGet(path, { fields, ...extra }); } catch (e) { last = e; if (e.code === 190) break; } }
  throw last;
}
async function igRefreshToken() {
  if (Date.now() - igState.refreshedAt < 864e5) return;
  igState.refreshedAt = Date.now();
  try {
    const j = await igGet(IG_HOST.replace(/\/v[0-9.]+$/, '') + '/refresh_access_token', { grant_type: 'ig_refresh_token' });
    if (j.access_token && j.access_token !== igToken()) {
      igState.token = j.access_token;
      try { // Node’da ishlasa .env faylidagi tokenni ham yangilab qo‘yamiz
        const fs = await import('node:fs/promises');
        const env = await fs.readFile('.env', 'utf8');
        await fs.writeFile('.env', env.replace(/^INSTAGRAM_TOKEN=.*$/m, 'INSTAGRAM_TOKEN=' + j.access_token));
      } catch {}
    }
  } catch {}
}

const PROFILE_FIELDS = ['user_id,username,name,biography,website,profile_picture_url,followers_count,follows_count,media_count,account_type', 'user_id,username,name,profile_picture_url,followers_count,follows_count,media_count'];
const MEDIA_BASE = 'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count';
const CHILDREN = ',children{media_type,media_url,thumbnail_url}';
const MEDIA_FIELDS = [MEDIA_BASE + ',reposts_count,shares_count' + CHILDREN, MEDIA_BASE + ',reposts_count' + CHILDREN, MEDIA_BASE + CHILDREN, MEDIA_BASE];
const STAT_FIELDS = ['id,like_count,comments_count,reposts_count', 'id,like_count,comments_count'];

async function igAllMedia(fieldSets, max = 300) {
  const out = []; let page = await igTry('/me/media', fieldSets, { limit: '50' });
  while (page) {
    out.push(...(page.data || []));
    if (out.length >= max || !page.paging?.next) break;
    page = await igGet(page.paging.next);
  }
  return out.slice(0, max);
}
async function igComments(id) {
  const all = []; let page = await igTry('/' + id + '/comments', ['id,text,username,timestamp,like_count,replies{id,text,username,timestamp,like_count}', 'id,text,username,timestamp,like_count'], { limit: '50' });
  while (page) { all.push(...(page.data || [])); if (all.length >= 500 || !page.paging?.next) break; page = await igGet(page.paging.next); }
  return all.map(c => ({ id: c.id, text: c.text || '', username: c.username || '', timestamp: c.timestamp, like_count: c.like_count || 0, replies: (c.replies?.data || []).map(r => ({ id: r.id, text: r.text || '', username: r.username || '', timestamp: r.timestamp, like_count: r.like_count || 0 })) }));
}
const clean = m => ({
  id: m.id, caption: m.caption || '', type: m.media_type, product: m.media_product_type || '', url: m.media_url || '', thumb: m.thumbnail_url || m.media_url || m.children?.data?.[0]?.thumbnail_url || m.children?.data?.[0]?.media_url || '',
  permalink: m.permalink, timestamp: m.timestamp, likes: m.like_count ?? null, comments: m.comments_count ?? 0, reposts: m.reposts_count ?? null, shares: m.shares_count ?? null,
  children: (m.children?.data || []).map(c => ({ type: c.media_type, url: c.media_url || '', thumb: c.thumbnail_url || c.media_url || '' }))
});

// Tezkor: profil sonlari va har bir postning like/komment/repost soni (har 10 s yangilanadi).
export async function instagramStats() {
  if (!igToken()) return { configured: false };
  if (igState.stats && Date.now() - igState.statsAt < 10000) return igState.stats;
  await igRefreshToken();
  const [profile, media] = await Promise.all([igTry('/me', ['followers_count,follows_count,media_count']), igAllMedia(STAT_FIELDS)]);
  igState.stats = { configured: true, followers: profile.followers_count ?? null, follows: profile.follows_count ?? null, posts: profile.media_count ?? null, media: media.map(m => ({ id: m.id, likes: m.like_count ?? null, comments: m.comments_count ?? 0, reposts: m.reposts_count ?? null })), updated: Date.now() };
  igState.statsAt = Date.now();
  return igState.stats;
}

// To‘liq: profil + barcha postlar + barcha kommentlar (har 2 daqiqada yangilanadi).
export async function instagramFull() {
  if (!igToken()) return { configured: false };
  if (igState.full && Date.now() - igState.fullAt < 120000) return igState.full;
  if (igState.pending) return igState.pending;
  igState.pending = (async () => {
    await igRefreshToken();
    const [profile, media] = await Promise.all([igTry('/me', PROFILE_FIELDS), igAllMedia(MEDIA_FIELDS)]);
    const posts = media.map(clean);
    // Kommentlarni 4 tadan parallel yuklaymiz; komment soni o‘zgarmagan postlar keshdan olinadi.
    const queue = posts.filter(p => p.comments > 0);
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let p; (p = queue.shift());) {
        const cached = igState.comments.get(p.id);
        if (cached && cached.count === p.comments) { p.commentList = cached.list; continue; }
        try { p.commentList = await igComments(p.id); igState.comments.set(p.id, { count: p.comments, list: p.commentList }); }
        catch { p.commentList = cached?.list || []; }
      }
    }));
    posts.forEach(p => { p.commentList ||= []; });
    // Aktiv storylar (24 soat). Akkaunt yoki API turi ruxsat bermasa — bo‘sh ro‘yxat.
    let stories = [];
    try { stories = ((await igGet('/me/stories', { fields: 'id,media_type,media_url,thumbnail_url,permalink,timestamp' })).data || []).map(s => ({ id: s.id, type: s.media_type, url: s.media_url || '', thumb: s.thumbnail_url || s.media_url || '', permalink: s.permalink || '', timestamp: s.timestamp })); } catch {}
    igState.full = { configured: true, profile: { username: profile.username, name: profile.name || '', bio: profile.biography || '', website: profile.website || '', avatar: profile.profile_picture_url || '', followers: profile.followers_count ?? null, follows: profile.follows_count ?? null, posts: profile.media_count ?? posts.length }, posts, stories, updated: Date.now() };
    igState.fullAt = Date.now();
    return igState.full;
  })();
  try { return await igState.pending; } finally { igState.pending = null; }
}
