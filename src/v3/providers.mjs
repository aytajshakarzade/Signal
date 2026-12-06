// Official OAuth providers for social account connections.
// Each provider is "configured" only when its developer-app credentials exist
// in the server environment. Nothing here fabricates a connected state: an
// account becomes connected only after a successful token exchange and a
// successful profile request against the platform's official API.

const env = name => String(process.env[name] || '').trim();
// Publishing scopes are opt-in: they trigger extra App Review on every platform,
// so read-only installs keep the smaller permission set.
const publishingEnabled = key => ['1', 'true', 'yes'].includes(env(`${key.toUpperCase()}_PUBLISHING`).toLowerCase());
const sleep = ms => new Promise(ok => setTimeout(ok, ms));

export async function httpJson(fetchImpl, url, init = {}, { retries = 2, label = 'provider' } = {}) {
  let attempt = 0; let lastError;
  while (attempt <= retries) {
    let response;
    try { response = await fetchImpl(url, { ...init, signal: init.signal || AbortSignal.timeout(20000) }); }
    catch (error) { lastError = Object.assign(new Error(`${label} serverinə qoşulmaq mümkün olmadı.`), { status: 502, code: 'provider_unreachable' }); attempt++; if (attempt <= retries) await sleep(400 * 2 ** attempt); continue; }
    const text = await response.text();
    let body; try { body = text ? JSON.parse(text) : {}; } catch { body = { raw: text.slice(0, 300) }; }
    if (response.ok && !body?.error?.code && !(body?.error && typeof body.error === 'string')) return body;
    const retryable = response.status === 429 || response.status >= 500;
    const providerMessage = String(body?.error?.message || body?.error_description || body?.message || body?.error || '').slice(0, 300);
    lastError = Object.assign(new Error(providerMessage || `${label} HTTP ${response.status}`), {
      status: response.status === 401 || response.status === 403 ? 401 : response.status === 429 ? 429 : 502,
      code: response.status === 401 || response.status === 403 ? 'provider_auth_failed' : response.status === 429 ? 'provider_rate_limited' : 'provider_error',
      providerStatus: response.status
    });
    if (!retryable || attempt === retries) throw lastError;
    attempt++;
    const retryAfter = Number(response.headers.get?.('retry-after')) || 0;
    await sleep(Math.min(8000, retryAfter ? retryAfter * 1000 : 500 * 2 ** attempt));
  }
  throw lastError;
}
const form = params => new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString();
const expiresAt = seconds => (Number(seconds) > 0 ? Date.now() + Number(seconds) * 1000 : null);
const num = v => (v === undefined || v === null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
function isoDuration(value) {
  const m = String(value || '').match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return null;
  return (Number(m[1] || 0) * 86400) + (Number(m[2] || 0) * 3600) + (Number(m[3] || 0) * 60) + Number(m[4] || 0);
}
const tagsFrom = text => [...new Set((String(text || '').match(/#[\p{L}\p{N}_]+/gu) || []).map(t => t.slice(1)))];

// Shared normaliser for synced content. Unavailable metrics stay null and are
// flagged in metricAvailability so the UI never shows a fake zero.
export function contentRow({ platform, externalId, url, caption, title, publishedAt, durationSeconds, thumbnailUrl, type, metrics }) {
  const availability = {}; const values = {};
  for (const key of ['views', 'likes', 'comments', 'shares', 'saves']) { const v = num(metrics?.[key]); availability[key] = v !== null; values[key] = v; }
  return {
    platform, externalId: String(externalId || ''), publishedAt: publishedAt || null,
    title: String(title || caption || `${platform} post`).trim().slice(0, 300),
    ...values, metricAvailability: availability,
    details: { url: url || '', caption: String(caption || '').slice(0, 12000), hashtags: tagsFrom(caption).slice(0, 40), durationSeconds: num(durationSeconds), thumbnailUrl: thumbnailUrl || '', type: type || '', transcript: '' }
  };
}

const google = {
  key: 'youtube', label: 'YouTube', envVars: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'], pkce: true,
  scopes: ['https://www.googleapis.com/auth/youtube.readonly', 'https://www.googleapis.com/auth/yt-analytics.readonly'],
  scopeLabels: ['Kanal profili', 'Öz videoların siyahısı', 'Video statistikası (baxış, bəyənmə, şərh)', 'YouTube Analytics (oxuma)'],
  publishing: { supported: false, reason: 'video_upload_only' },
  contentSupport: 'supported', reviewNote: 'Google OAuth consent screen “Testing” rejimində yalnız test istifadəçiləri qoşula bilər; ictimai istifadə üçün Google yoxlaması tələb olunur.',
  configured: () => Boolean(env('GOOGLE_CLIENT_ID') && env('GOOGLE_CLIENT_SECRET')),
  authorizeUrl({ state, challenge, redirectUri }) {
    const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    u.search = form({ client_id: env('GOOGLE_CLIENT_ID'), redirect_uri: redirectUri, response_type: 'code', scope: this.scopes.join(' '), access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state, code_challenge: challenge, code_challenge_method: 'S256' });
    return u.toString();
  },
  async exchangeCode({ code, verifier, redirectUri }, f) {
    const t = await httpJson(f, 'https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ client_id: env('GOOGLE_CLIENT_ID'), client_secret: env('GOOGLE_CLIENT_SECRET'), code, code_verifier: verifier, grant_type: 'authorization_code', redirect_uri: redirectUri }) }, { retries: 0, label: 'Google' });
    return { accessToken: t.access_token, refreshToken: t.refresh_token || '', expiresAt: expiresAt(t.expires_in), scope: t.scope || '' };
  },
  async refresh(tokens, f) {
    const t = await httpJson(f, 'https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ client_id: env('GOOGLE_CLIENT_ID'), client_secret: env('GOOGLE_CLIENT_SECRET'), refresh_token: tokens.refreshToken, grant_type: 'refresh_token' }) }, { retries: 1, label: 'Google' });
    return { accessToken: t.access_token, refreshToken: t.refresh_token || tokens.refreshToken, expiresAt: expiresAt(t.expires_in), scope: t.scope || tokens.scope };
  },
  async revoke(tokens, f) { await httpJson(f, `https://oauth2.googleapis.com/revoke?${form({ token: tokens.refreshToken || tokens.accessToken })}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, { retries: 0, label: 'Google' }); },
  async fetchProfile(tokens, f) {
    const body = await httpJson(f, 'https://www.googleapis.com/youtube/v3/channels?part=snippet,contentDetails,statistics&mine=true', { headers: { Authorization: `Bearer ${tokens.accessToken}` } }, { label: 'YouTube' });
    const ch = body.items?.[0];
    if (!ch) throw Object.assign(new Error('Bu Google hesabında YouTube kanalı tapılmadı.'), { status: 404, code: 'youtube_channel_missing' });
    return { accountId: ch.id, handle: ch.snippet?.customUrl || '', name: ch.snippet?.title || 'YouTube kanalı', avatarUrl: ch.snippet?.thumbnails?.default?.url || '', meta: { uploadsPlaylistId: ch.contentDetails?.relatedPlaylists?.uploads || '', subscriberCount: ch.statistics?.hiddenSubscriberCount ? null : num(ch.statistics?.subscriberCount), videoCount: num(ch.statistics?.videoCount) } };
  },
  // Channel-level daily analytics (YouTube Analytics API). Optional: returns
  // null when the scope was not granted or the channel has no analytics yet.
  async fetchAccountInsights(tokens, account, f) {
    const profile = await this.fetchProfile(tokens, f);
    const end = new Date(); const start = new Date(Date.now() - 28 * 86400000);
    let daily = null;
    try {
      const r = await httpJson(f, `https://youtubeanalytics.googleapis.com/v2/reports?${form({ ids: 'channel==MINE', startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10), metrics: 'views,likes,subscribersGained,subscribersLost,estimatedMinutesWatched', dimensions: 'day', sort: 'day' })}`, { headers: { Authorization: `Bearer ${tokens.accessToken}` } }, { retries: 0, label: 'YouTube Analytics' });
      const cols = (r.columnHeaders || []).map(c => c.name);
      daily = (r.rows || []).map(row => Object.fromEntries(cols.map((c, i) => [c, row[i]])));
    } catch { daily = null; }
    return { followers: profile.meta?.subscriberCount ?? null, mediaCount: profile.meta?.videoCount ?? null, avatarUrl: profile.avatarUrl, name: profile.name, audience: null, daily };
  },
  async fetchContent(tokens, account, { limit, onProgress }, f) {
    const playlistId = account.meta?.uploadsPlaylistId;
    if (!playlistId) return [];
    const ids = []; let pageToken = '';
    while (ids.length < limit) {
      const page = await httpJson(f, `https://www.googleapis.com/youtube/v3/playlistItems?${form({ part: 'contentDetails', playlistId, maxResults: Math.min(50, limit - ids.length), pageToken })}`, { headers: { Authorization: `Bearer ${tokens.accessToken}` } }, { label: 'YouTube' });
      for (const it of page.items || []) if (it.contentDetails?.videoId) ids.push(it.contentDetails.videoId);
      onProgress?.(Math.min(ids.length, limit), limit);
      if (!page.nextPageToken) break; pageToken = page.nextPageToken;
    }
    const rows = [];
    for (let i = 0; i < ids.length; i += 50) {
      const batch = await httpJson(f, `https://www.googleapis.com/youtube/v3/videos?${form({ part: 'snippet,statistics,contentDetails', id: ids.slice(i, i + 50).join(',') })}`, { headers: { Authorization: `Bearer ${tokens.accessToken}` } }, { label: 'YouTube' });
      for (const v of batch.items || []) {
        const seconds = isoDuration(v.contentDetails?.duration);
        rows.push(contentRow({ platform: 'YouTube', externalId: v.id, url: `https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}`, caption: [v.snippet?.title, v.snippet?.description].filter(Boolean).join('\n\n'), title: v.snippet?.title, publishedAt: v.snippet?.publishedAt, durationSeconds: seconds, thumbnailUrl: v.snippet?.thumbnails?.medium?.url || '', type: seconds !== null && seconds <= 60 ? 'short' : 'video', metrics: { views: v.statistics?.viewCount, likes: v.statistics?.likeCount, comments: v.statistics?.commentCount } }));
      }
    }
    return rows.slice(0, limit);
  }
};

const GRAPH_VERSION = () => env('META_GRAPH_VERSION') || 'v21.0';
const instagram = {
  refreshWindowMs: 7 * 86400000, // long-lived tokens (60 days) are refreshed a week before expiry
  key: 'instagram', label: 'Instagram', envVars: ['INSTAGRAM_CLIENT_ID', 'INSTAGRAM_CLIENT_SECRET'], pkce: false,
  get scopes() { return ['instagram_business_basic', 'instagram_business_manage_insights', ...(publishingEnabled('instagram') ? ['instagram_business_content_publish'] : [])]; },
  publishing: { supported: true, requiresScope: 'instagram_business_content_publish', needs: 'image_url', get enabled() { return publishingEnabled('instagram'); } },
  get scopeLabels() { return [...['Profil (istifadəçi adı, hesab tipi)', 'Öz paylaşımların (media siyahısı)', 'Paylaşım statistikası (insights)'], ...(publishingEnabled('instagram') ? ['Paylaşım dərc etmək (yalnız sənin təsdiqinlə)'] : [])]; },
  contentSupport: 'supported', reviewNote: 'Yalnız Business və Creator Instagram hesabları dəstəklənir. Meta App Review tamamlanana qədər yalnız app rolları olan hesablar qoşula bilər.',
  configured: () => Boolean(env('INSTAGRAM_CLIENT_ID') && env('INSTAGRAM_CLIENT_SECRET')),
  authorizeUrl({ state, redirectUri }) {
    const u = new URL('https://www.instagram.com/oauth/authorize');
    u.search = form({ client_id: env('INSTAGRAM_CLIENT_ID'), redirect_uri: redirectUri, response_type: 'code', scope: this.scopes.join(','), state });
    return u.toString();
  },
  async exchangeCode({ code, redirectUri }, f) {
    const short = await httpJson(f, 'https://api.instagram.com/oauth/access_token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ client_id: env('INSTAGRAM_CLIENT_ID'), client_secret: env('INSTAGRAM_CLIENT_SECRET'), grant_type: 'authorization_code', redirect_uri: redirectUri, code: String(code).replace(/#_$/, '') }) }, { retries: 0, label: 'Instagram' });
    const token = short.data?.[0]?.access_token || short.access_token;
    const long = await httpJson(f, `https://graph.instagram.com/access_token?${form({ grant_type: 'ig_exchange_token', client_secret: env('INSTAGRAM_CLIENT_SECRET'), access_token: token })}`, {}, { retries: 1, label: 'Instagram' });
    return { accessToken: long.access_token || token, refreshToken: '', expiresAt: expiresAt(long.expires_in), scope: this.scopes.join(',') };
  },
  async refresh(tokens, f) {
    const t = await httpJson(f, `https://graph.instagram.com/refresh_access_token?${form({ grant_type: 'ig_refresh_token', access_token: tokens.accessToken })}`, {}, { retries: 1, label: 'Instagram' });
    return { ...tokens, accessToken: t.access_token, expiresAt: expiresAt(t.expires_in) };
  },
  async revoke() { /* Instagram Login has no token revocation endpoint; the token is deleted locally and the user can remove the app in Instagram settings. */ },
  async fetchProfile(tokens, f) {
    const me = await httpJson(f, `https://graph.instagram.com/${GRAPH_VERSION()}/me?${form({ fields: 'user_id,username,name,account_type,media_count,profile_picture_url,followers_count,follows_count', access_token: tokens.accessToken })}`, {}, { label: 'Instagram' });
    return { accountId: String(me.user_id || me.id), handle: me.username || '', name: me.name || me.username || 'Instagram', avatarUrl: me.profile_picture_url || '', meta: { accountType: me.account_type || '', mediaCount: num(me.media_count), followersCount: num(me.followers_count), followsCount: num(me.follows_count) } };
  },
  async fetchAccountInsights(tokens, account, f) {
    const profile = await this.fetchProfile(tokens, f);
    let audience = null;
    try { // requires ≥100 followers; Meta returns an error otherwise
      const r = await httpJson(f, `https://graph.instagram.com/${GRAPH_VERSION()}/${encodeURIComponent(account.accountId)}/insights?${form({ metric: 'follower_demographics', period: 'lifetime', metric_type: 'total_value', breakdown: 'country', access_token: tokens.accessToken })}`, {}, { retries: 0, label: 'Instagram insights' });
      const rows = r.data?.[0]?.total_value?.breakdowns?.[0]?.results || [];
      audience = rows.length ? { breakdown: 'country', rows: rows.map(x => ({ key: x.dimension_values?.[0] || '', value: num(x.value) })).sort((a, b) => (b.value || 0) - (a.value || 0)).slice(0, 10) } : null;
    } catch { audience = null; }
    return { followers: profile.meta?.followersCount ?? null, mediaCount: profile.meta?.mediaCount ?? null, avatarUrl: profile.avatarUrl, name: profile.name, audience, daily: null };
  },
  // Two-step container publish. Instagram cannot publish text-only posts; an
  // image URL reachable by Meta's servers is required.
  async publish({ caption, mediaUrl }, tokens, account, f) {
    if (!mediaUrl) throw Object.assign(new Error('Instagram yalnız şəkil/video ilə paylaşım qəbul edir. Şəkil linki əlavə et.'), { status: 400, code: 'media_required' });
    const container = await httpJson(f, `https://graph.instagram.com/${GRAPH_VERSION()}/${encodeURIComponent(account.accountId)}/media`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ image_url: mediaUrl, caption, access_token: tokens.accessToken }) }, { retries: 0, label: 'Instagram' });
    const published = await httpJson(f, `https://graph.instagram.com/${GRAPH_VERSION()}/${encodeURIComponent(account.accountId)}/media_publish`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ creation_id: container.id, access_token: tokens.accessToken }) }, { retries: 0, label: 'Instagram' });
    let url = '';
    try { url = (await httpJson(f, `https://graph.instagram.com/${GRAPH_VERSION()}/${encodeURIComponent(published.id)}?${form({ fields: 'permalink', access_token: tokens.accessToken })}`, {}, { retries: 0, label: 'Instagram' })).permalink || ''; } catch { url = ''; }
    return { externalId: String(published.id), url };
  },
  async fetchContent(tokens, account, { limit, onProgress }, f) {
    const rows = []; let next = `https://graph.instagram.com/${GRAPH_VERSION()}/me/media?${form({ fields: 'id,caption,media_type,media_product_type,permalink,thumbnail_url,media_url,timestamp,like_count,comments_count', limit: Math.min(50, limit), access_token: tokens.accessToken })}`;
    while (next && rows.length < limit) {
      const page = await httpJson(f, next, {}, { label: 'Instagram' });
      for (const m of page.data || []) {
        if (rows.length >= limit) break;
        let insights = {};
        try {
          const metricNames = 'views,saved,shares,reach';
          const ins = await httpJson(f, `https://graph.instagram.com/${GRAPH_VERSION()}/${encodeURIComponent(m.id)}/insights?${form({ metric: metricNames, access_token: tokens.accessToken })}`, {}, { retries: 0, label: 'Instagram insights' });
          for (const entry of ins.data || []) insights[entry.name] = entry.values?.[0]?.value ?? entry.total_value?.value;
        } catch { insights = {}; /* insights may be unavailable for some media types; keep metrics as unavailable */ }
        rows.push(contentRow({ platform: 'Instagram', externalId: m.id, url: m.permalink, caption: m.caption || '', publishedAt: m.timestamp, thumbnailUrl: m.thumbnail_url || (m.media_type === 'IMAGE' ? m.media_url : '') || '', type: m.media_product_type === 'REELS' ? 'reel' : String(m.media_type || '').toLowerCase(), metrics: { views: insights.views, likes: m.like_count, comments: m.comments_count, shares: insights.shares, saves: insights.saved } }));
        if (insights.reach !== undefined) rows.at(-1).details.reach = num(insights.reach);
      }
      onProgress?.(rows.length, limit);
      next = page.paging?.next || '';
    }
    return rows;
  }
};

const facebook = {
  key: 'facebook', label: 'Facebook', envVars: ['FACEBOOK_APP_ID', 'FACEBOOK_APP_SECRET'], pkce: false,
  get scopes() { return ['pages_show_list', 'pages_read_engagement', 'read_insights', ...(publishingEnabled('facebook') ? ['pages_manage_posts'] : [])]; },
  publishing: { supported: true, requiresScope: 'pages_manage_posts', needs: 'text', get enabled() { return publishingEnabled('facebook'); } },
  get scopeLabels() { return [...['İdarə etdiyin Səhifələrin siyahısı', 'Səhifə paylaşımları və reaksiyalar', 'Səhifə statistikası'], ...(publishingEnabled('facebook') ? ['Paylaşım dərc etmək (yalnız sənin təsdiqinlə)'] : [])]; },
  contentSupport: 'supported', reviewNote: 'Yalnız idarə etdiyin Facebook Səhifələri dəstəklənir (şəxsi profil yox). Meta App Review tələb olunur.',
  configured: () => Boolean(env('FACEBOOK_APP_ID') && env('FACEBOOK_APP_SECRET')),
  authorizeUrl({ state, redirectUri }) {
    const u = new URL(`https://www.facebook.com/${GRAPH_VERSION()}/dialog/oauth`);
    u.search = form({ client_id: env('FACEBOOK_APP_ID'), redirect_uri: redirectUri, response_type: 'code', scope: this.scopes.join(','), state });
    return u.toString();
  },
  async exchangeCode({ code, redirectUri }, f) {
    const t = await httpJson(f, `https://graph.facebook.com/${GRAPH_VERSION()}/oauth/access_token?${form({ client_id: env('FACEBOOK_APP_ID'), client_secret: env('FACEBOOK_APP_SECRET'), redirect_uri: redirectUri, code })}`, {}, { retries: 0, label: 'Facebook' });
    const long = await httpJson(f, `https://graph.facebook.com/${GRAPH_VERSION()}/oauth/access_token?${form({ grant_type: 'fb_exchange_token', client_id: env('FACEBOOK_APP_ID'), client_secret: env('FACEBOOK_APP_SECRET'), fb_exchange_token: t.access_token })}`, {}, { retries: 1, label: 'Facebook' });
    return { accessToken: long.access_token || t.access_token, refreshToken: '', expiresAt: expiresAt(long.expires_in || t.expires_in), scope: this.scopes.join(',') };
  },
  async refresh(tokens) { throw Object.assign(new Error('Facebook bağlantısının müddəti bitib. Hesabı yenidən qoş.'), { status: 401, code: 'reauth_required', tokens }); },
  async revoke(tokens, f) { await httpJson(f, `https://graph.facebook.com/${GRAPH_VERSION()}/me/permissions?${form({ access_token: tokens.accessToken })}`, { method: 'DELETE' }, { retries: 0, label: 'Facebook' }); },
  async fetchProfile(tokens, f) {
    const pages = await httpJson(f, `https://graph.facebook.com/${GRAPH_VERSION()}/me/accounts?${form({ fields: 'id,name,category,access_token,picture{url},followers_count,fan_count', access_token: tokens.accessToken })}`, {}, { label: 'Facebook' });
    const page = pages.data?.[0];
    if (!page) throw Object.assign(new Error('Bu Facebook hesabının idarə etdiyi Səhifə tapılmadı.'), { status: 404, code: 'facebook_page_missing' });
    return { accountId: page.id, handle: '', name: page.name, avatarUrl: page.picture?.data?.url || '', meta: { category: page.category || '', pageCount: pages.data.length, followersCount: num(page.followers_count ?? page.fan_count) }, pageToken: page.access_token };
  },
  async fetchAccountInsights(tokens, account, f) {
    const page = await httpJson(f, `https://graph.facebook.com/${GRAPH_VERSION()}/${encodeURIComponent(account.accountId)}?${form({ fields: 'name,followers_count,fan_count,picture{url}', access_token: tokens.pageToken || tokens.accessToken })}`, {}, { label: 'Facebook' });
    return { followers: num(page.followers_count ?? page.fan_count), mediaCount: null, avatarUrl: page.picture?.data?.url || '', name: page.name, audience: null, daily: null };
  },
  async publish({ caption, link }, tokens, account, f) {
    const r = await httpJson(f, `https://graph.facebook.com/${GRAPH_VERSION()}/${encodeURIComponent(account.accountId)}/feed`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ message: caption, link, access_token: tokens.pageToken || tokens.accessToken }) }, { retries: 0, label: 'Facebook' });
    return { externalId: String(r.id), url: r.id ? `https://www.facebook.com/${r.id}` : '' };
  },
  async fetchContent(tokens, account, { limit, onProgress }, f) {
    const token = tokens.pageToken || tokens.accessToken;
    const rows = []; let next = `https://graph.facebook.com/${GRAPH_VERSION()}/${encodeURIComponent(account.accountId)}/posts?${form({ fields: 'id,message,created_time,permalink_url,shares,full_picture,attachments{media_type},reactions.summary(total_count).limit(0),comments.summary(total_count).limit(0)', limit: Math.min(50, limit), access_token: token })}`;
    while (next && rows.length < limit) {
      const page = await httpJson(f, next, {}, { label: 'Facebook' });
      for (const p of page.data || []) {
        if (rows.length >= limit) break;
        rows.push(contentRow({ platform: 'Facebook', externalId: p.id, url: p.permalink_url, caption: p.message || '', publishedAt: p.created_time, thumbnailUrl: p.full_picture || '', type: p.attachments?.data?.[0]?.media_type || 'post', metrics: { likes: p.reactions?.summary?.total_count, comments: p.comments?.summary?.total_count, shares: p.shares?.count ?? null } }));
      }
      onProgress?.(rows.length, limit);
      next = page.paging?.next || '';
    }
    return rows;
  }
};

const tiktok = {
  key: 'tiktok', label: 'TikTok', envVars: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'], pkce: false,
  scopes: ['user.info.basic', 'user.info.profile', 'user.info.stats', 'video.list'],
  scopeLabels: ['Əsas profil məlumatı', 'İstifadəçi adı və profil linki', 'İzləyici, bəyənmə və video sayı', 'Öz public videolarının siyahısı və statistikası'],
  publishing: { supported: false, reason: 'content_posting_api_audit' },
  contentSupport: 'supported', reviewNote: 'TikTok Login Kit üçün tətbiq TikTok Developers-də təsdiqlənməlidir; sandbox rejimində yalnız test istifadəçiləri qoşula bilər.',
  configured: () => Boolean(env('TIKTOK_CLIENT_KEY') && env('TIKTOK_CLIENT_SECRET')),
  authorizeUrl({ state, redirectUri }) {
    const u = new URL('https://www.tiktok.com/v2/auth/authorize/');
    u.search = form({ client_key: env('TIKTOK_CLIENT_KEY'), scope: this.scopes.join(','), response_type: 'code', redirect_uri: redirectUri, state });
    return u.toString();
  },
  async exchangeCode({ code, redirectUri }, f) {
    const t = await httpJson(f, 'https://open.tiktokapis.com/v2/oauth/token/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ client_key: env('TIKTOK_CLIENT_KEY'), client_secret: env('TIKTOK_CLIENT_SECRET'), code, grant_type: 'authorization_code', redirect_uri: redirectUri }) }, { retries: 0, label: 'TikTok' });
    return { accessToken: t.access_token, refreshToken: t.refresh_token || '', expiresAt: expiresAt(t.expires_in), scope: t.scope || '', openId: t.open_id || '' };
  },
  async refresh(tokens, f) {
    const t = await httpJson(f, 'https://open.tiktokapis.com/v2/oauth/token/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ client_key: env('TIKTOK_CLIENT_KEY'), client_secret: env('TIKTOK_CLIENT_SECRET'), grant_type: 'refresh_token', refresh_token: tokens.refreshToken }) }, { retries: 1, label: 'TikTok' });
    return { ...tokens, accessToken: t.access_token, refreshToken: t.refresh_token || tokens.refreshToken, expiresAt: expiresAt(t.expires_in) };
  },
  async revoke(tokens, f) { await httpJson(f, 'https://open.tiktokapis.com/v2/oauth/revoke/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ client_key: env('TIKTOK_CLIENT_KEY'), client_secret: env('TIKTOK_CLIENT_SECRET'), token: tokens.accessToken }) }, { retries: 0, label: 'TikTok' }); },
  async fetchProfile(tokens, f) {
    const body = await httpJson(f, 'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url,username,follower_count,following_count,likes_count,video_count', { headers: { Authorization: `Bearer ${tokens.accessToken}` } }, { label: 'TikTok' });
    const u = body.data?.user || {};
    return { accountId: u.open_id || tokens.openId, handle: u.username || '', name: u.display_name || 'TikTok', avatarUrl: u.avatar_url || '', meta: { followersCount: num(u.follower_count), likesCount: num(u.likes_count), videoCount: num(u.video_count) } };
  },
  async fetchAccountInsights(tokens, account, f) {
    const profile = await this.fetchProfile(tokens, f);
    return { followers: profile.meta.followersCount, mediaCount: profile.meta.videoCount, avatarUrl: profile.avatarUrl, name: profile.name, audience: null, daily: null };
  },
  async fetchContent(tokens, account, { limit, onProgress }, f) {
    const rows = []; let cursor; let hasMore = true;
    while (hasMore && rows.length < limit) {
      const body = await httpJson(f, 'https://open.tiktokapis.com/v2/video/list/?fields=id,title,video_description,duration,cover_image_url,share_url,create_time,like_count,comment_count,share_count,view_count', { method: 'POST', headers: { Authorization: `Bearer ${tokens.accessToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ max_count: Math.min(20, limit - rows.length), ...(cursor ? { cursor } : {}) }) }, { label: 'TikTok' });
      for (const v of body.data?.videos || []) rows.push(contentRow({ platform: 'TikTok', externalId: v.id, url: v.share_url, caption: v.video_description || v.title || '', title: v.title, publishedAt: v.create_time ? new Date(Number(v.create_time) * 1000).toISOString() : null, durationSeconds: v.duration, thumbnailUrl: v.cover_image_url || '', type: 'video', metrics: { views: v.view_count, likes: v.like_count, comments: v.comment_count, shares: v.share_count } }));
      onProgress?.(Math.min(rows.length, limit), limit);
      hasMore = Boolean(body.data?.has_more); cursor = body.data?.cursor;
    }
    return rows.slice(0, limit);
  }
};

const linkedin = {
  key: 'linkedin', label: 'LinkedIn', envVars: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'], pkce: false,
  get scopes() { return ['openid', 'profile', ...(publishingEnabled('linkedin') ? ['w_member_social'] : [])]; },
  get scopeLabels() { return [...['Ad və profil şəkli (OpenID)'], ...(publishingEnabled('linkedin') ? ['Paylaşım dərc etmək (yalnız sənin təsdiqinlə)'] : [])]; },
  publishing: { supported: true, requiresScope: 'w_member_social', needs: 'text', get enabled() { return publishingEnabled('linkedin'); } },
  contentSupport: 'approval_required', reviewNote: 'Paylaşım statistikası LinkedIn Community Management API təsdiqi tələb edir. Təsdiqə qədər yalnız profil bağlantısı mümkündür.',
  configured: () => Boolean(env('LINKEDIN_CLIENT_ID') && env('LINKEDIN_CLIENT_SECRET')),
  authorizeUrl({ state, redirectUri }) {
    const u = new URL('https://www.linkedin.com/oauth/v2/authorization');
    u.search = form({ response_type: 'code', client_id: env('LINKEDIN_CLIENT_ID'), redirect_uri: redirectUri, state, scope: this.scopes.join(' ') });
    return u.toString();
  },
  async exchangeCode({ code, redirectUri }, f) {
    const t = await httpJson(f, 'https://www.linkedin.com/oauth/v2/accessToken', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ grant_type: 'authorization_code', code, redirect_uri: redirectUri, client_id: env('LINKEDIN_CLIENT_ID'), client_secret: env('LINKEDIN_CLIENT_SECRET') }) }, { retries: 0, label: 'LinkedIn' });
    return { accessToken: t.access_token, refreshToken: t.refresh_token || '', expiresAt: expiresAt(t.expires_in), scope: t.scope || '' };
  },
  async refresh(tokens) { throw Object.assign(new Error('LinkedIn bağlantısının müddəti bitib. Hesabı yenidən qoş.'), { status: 401, code: 'reauth_required', tokens }); },
  async revoke() { /* LinkedIn does not offer a public revocation endpoint for this flow; local tokens are deleted. */ },
  async fetchProfile(tokens, f) {
    const me = await httpJson(f, 'https://api.linkedin.com/v2/userinfo', { headers: { Authorization: `Bearer ${tokens.accessToken}` } }, { label: 'LinkedIn' });
    return { accountId: me.sub, handle: '', name: me.name || 'LinkedIn', avatarUrl: me.picture || '', meta: {} };
  },
  async fetchContent() { throw Object.assign(new Error('LinkedIn paylaşım statistikası üçün platforma təsdiqi gözlənilir.'), { status: 409, code: 'platform_approval_required' }); },
  // Posts API (versioned). The member URN comes from the OpenID `sub`.
  async publish({ caption }, tokens, account, f) {
    const response = await f('https://api.linkedin.com/rest/posts', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { Authorization: `Bearer ${tokens.accessToken}`, 'Content-Type': 'application/json', 'LinkedIn-Version': env('LINKEDIN_API_VERSION') || '202511', 'X-Restli-Protocol-Version': '2.0.0' },
      body: JSON.stringify({ author: `urn:li:person:${account.accountId}`, commentary: caption, visibility: 'PUBLIC', distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] }, lifecycleState: 'PUBLISHED', isReshareDisabledByAuthor: false }) });
    if (!response.ok) { const text = await response.text().catch(() => ''); throw Object.assign(new Error(text.slice(0, 200) || `LinkedIn HTTP ${response.status}`), { status: response.status === 401 || response.status === 403 ? 401 : 502, code: response.status === 401 || response.status === 403 ? 'provider_auth_failed' : 'provider_error' }); }
    const urn = response.headers.get('x-restli-id') || '';
    return { externalId: urn, url: urn ? `https://www.linkedin.com/feed/update/${encodeURIComponent(urn)}/` : '' };
  }
};

// Pinterest v5 OAuth authorization-code flow (read only).
// https://developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/
const pinterest = {
  key: 'pinterest', label: 'Pinterest', envVars: ['PINTEREST_APP_ID','PINTEREST_APP_SECRET'], pkce: false,
  scopes: ['user_accounts:read','boards:read','pins:read'],
  scopeLabels: ['Profil məlumatları','Lövhələri oxumaq','Pinləri oxumaq'],
  contentSupport: 'supported', publishing: { supported:false, reason:'read_only' },
  reviewNote: 'Pinterest developer tətbiqi və uyğun API access təsdiqi tələb olunur. Bu adapter yalnız profil və pinləri oxuyur; statistikalar əlçatan olmadıqda boş qalır.',
  configured: () => Boolean(env('PINTEREST_APP_ID') && env('PINTEREST_APP_SECRET')),
  authorizeUrl({state,redirectUri}) {
    const u = new URL('https://www.pinterest.com/oauth/');
    u.search = form({client_id:env('PINTEREST_APP_ID'),redirect_uri:redirectUri,response_type:'code',scope:this.scopes.join(','),state});
    return u.toString();
  },
  async tokenRequest(params,f) {
    const t=await httpJson(f,'https://api.pinterest.com/v5/oauth/token',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(env('PINTEREST_APP_ID')+':'+env('PINTEREST_APP_SECRET')).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:form(params)},{retries:0,label:'Pinterest'});
    if(!t.access_token) throw Object.assign(new Error('Pinterest token missing'),{code:'token_missing'});
    return {accessToken:t.access_token,refreshToken:t.refresh_token || '',expiresAt:expiresAt(t.expires_in),scope:t.scope || ''};
  },
  async exchangeCode({code,redirectUri},f) {return this.tokenRequest({grant_type:'authorization_code',code,redirect_uri:redirectUri,continuous_refresh:'true'},f);},
  async refresh(tokens,f) {const next=await this.tokenRequest({grant_type:'refresh_token',refresh_token:tokens.refreshToken},f);return {...tokens,...next,refreshToken:next.refreshToken || tokens.refreshToken,scope:next.scope || tokens.scope};},
  async revoke() { /* Local disconnect; revoke app access in Pinterest account settings. */ },
  async fetchProfile(tokens,f) {
    const me=await httpJson(f,'https://api.pinterest.com/v5/user_account',{headers:{Authorization:`Bearer ${tokens.accessToken}`}},{label:'Pinterest'});
    if(!me.id && !me.username) throw Object.assign(new Error('Pinterest profile missing'),{code:'profile_missing'});
    return {accountId:String(me.id || me.username),handle:me.username || '',name:me.business_name || me.username || 'Pinterest',avatarUrl:me.profile_image || '',meta:{accountType:me.account_type || ''}};
  },
  async fetchContent(tokens,account,{limit,onProgress},f) {
    const rows=[];const seen=new Set();const bookmarks=new Set();let bookmark='';
    for(let pages=0;pages<Math.ceil(limit/10)+5 && rows.length<limit;pages++){
      const u=new URL('https://api.pinterest.com/v5/pins');u.search=form({page_size:Math.min(100,limit-rows.length),bookmark});
      const page=await httpJson(f,u.toString(),{headers:{Authorization:`Bearer ${tokens.accessToken}`}},{label:'Pinterest'});
      for(const pin of page.items || []) {if(!pin.id || seen.has(pin.id)) continue; seen.add(pin.id);rows.push(contentRow({platform:'Pinterest',externalId:pin.id,url:`https://www.pinterest.com/pin/${encodeURIComponent(pin.id)}/`,caption:pin.description,title:pin.title,publishedAt:pin.created_at,thumbnailUrl:pin.media?.images?.['400x300']?.url,type:pin.media?.media_type || 'pin',metrics:{}}));}
      onProgress?.(Math.min(rows.length,limit),limit);
      if(!page.bookmark || bookmarks.has(page.bookmark) || !(page.items || []).length)break;
      bookmark=page.bookmark;bookmarks.add(bookmark);
    }
    return rows.slice(0,limit);
  }
};

export const PROVIDERS = Object.freeze({ instagram, tiktok, youtube: google, facebook, linkedin, pinterest });
export const PROVIDER_ORDER = ['instagram', 'tiktok', 'youtube', 'facebook', 'linkedin', 'pinterest'];
