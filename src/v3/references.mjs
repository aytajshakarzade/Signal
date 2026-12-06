// Reference link parsing. Only well-known public hosts are accepted and the
// server never fetches the submitted URL itself (SSRF protection): data is
// obtained through the configured Apify actors, which receive the validated
// URL/handle as input.

const HOSTS = {
  instagram: ['instagram.com'],
  tiktok: ['tiktok.com'],
  youtube: ['youtube.com', 'youtu.be', 'm.youtube.com'],
  linkedin: ['linkedin.com']
};
const SHORT_LINK_HOSTS = ['vm.tiktok.com', 'vt.tiktok.com', 'lnkd.in', 'instagr.am'];

function hostMatches(host, list) { return list.some(h => host === h || host.endsWith(`.${h}`)); }

export function parseReferenceUrl(raw) {
  const value = String(raw || '').trim();
  if (!value || value.length > 600) throw Object.assign(new Error('Referans linkini daxil et.'), { status: 400, code: 'reference_url_required' });
  let url;
  try { url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`); }
  catch { throw Object.assign(new Error('Link formatı düzgün deyil.'), { status: 400, code: 'reference_url_invalid' }); }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) throw Object.assign(new Error('Yalnız standart https linkləri qəbul edilir.'), { status: 400, code: 'reference_url_invalid' });
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  if (SHORT_LINK_HOSTS.includes(host)) throw Object.assign(new Error('Qısaldılmış link dəstəklənmir. Paylaşımı brauzerdə açıb tam linki kopyala.'), { status: 400, code: 'reference_short_link' });
  const platform = Object.keys(HOSTS).find(p => hostMatches(host, HOSTS[p]));
  if (!platform) throw Object.assign(new Error('Bu platforma dəstəklənmir. Instagram, TikTok, YouTube və ya LinkedIn linki daxil et.'), { status: 400, code: 'reference_platform_unsupported' });
  const parts = url.pathname.split('/').filter(Boolean);
  const clean = new URL(`https://${host === 'youtu.be' ? 'youtu.be' : `www.${host.replace(/^m\./, '')}`}${url.pathname}`);
  let type = 'unknown', handle = '', externalId = '';

  if (platform === 'instagram') {
    if (['p', 'reel', 'reels', 'tv'].includes(parts[0]) && parts[1]) { type = parts[0] === 'p' ? 'post' : 'video'; externalId = parts[1]; }
    else if (parts[0] && /^[\w.]{1,30}$/.test(parts[0]) && !['explore', 'stories', 'accounts', 'direct'].includes(parts[0])) { type = 'profile'; handle = parts[0]; }
  } else if (platform === 'tiktok') {
    if (parts[0]?.startsWith('@') && parts[1] === 'video' && /^\d+$/.test(parts[2] || '')) { type = 'video'; handle = parts[0].slice(1); externalId = parts[2]; }
    else if (parts[0]?.startsWith('@') && parts.length === 1) { type = 'profile'; handle = parts[0].slice(1); }
  } else if (platform === 'youtube') {
    if (host === 'youtu.be' && /^[\w-]{6,20}$/.test(parts[0] || '')) { type = 'video'; externalId = parts[0]; }
    else if (parts[0] === 'watch' && /^[\w-]{6,20}$/.test(url.searchParams.get('v') || '')) { type = 'video'; externalId = url.searchParams.get('v'); clean.search = `?v=${externalId}`; }
    else if (parts[0] === 'shorts' && /^[\w-]{6,20}$/.test(parts[1] || '')) { type = 'video'; externalId = parts[1]; }
    else if (parts[0]?.startsWith('@')) { type = 'profile'; handle = parts[0].slice(1); }
    else if (['channel', 'c', 'user'].includes(parts[0]) && parts[1]) { type = 'profile'; handle = parts[1]; }
  } else if (platform === 'linkedin') {
    if (parts[0] === 'posts' || (parts[0] === 'feed' && parts[1] === 'update')) { type = 'post'; externalId = parts.slice(1).join('/').slice(0, 200); }
    else if (['in', 'company'].includes(parts[0]) && parts[1]) { type = 'profile'; handle = parts[1]; }
  }
  if (type === 'unknown') throw Object.assign(new Error('Linkdən profil və ya paylaşım müəyyən edilmədi. Profil, video və ya paylaşım linkini yoxla.'), { status: 400, code: 'reference_type_unknown' });
  return { platform, type, handle, externalId, url: clean.toString() };
}

// Apify actor inputs for reference fetching. Returns null when no public
// source is available for this platform/type (shown to the user honestly).
export const REFERENCE_ACTORS = Object.freeze({
  instagram: 'apify~instagram-reel-scraper',
  tiktok: 'clockworks~tiktok-scraper',
  youtube_profile: 'streamers~youtube-shorts-scraper',
  youtube_video: 'streamers~youtube-scraper'
});
export function referenceActorPlan(ref, limit = 12) {
  if (ref.platform === 'instagram') return { actor: REFERENCE_ACTORS.instagram, input: { username: [ref.type === 'profile' ? ref.handle : ref.url], resultsLimit: ref.type === 'profile' ? limit : 1, includeTranscript: true, skipPinnedPosts: false } };
  if (ref.platform === 'tiktok') return ref.type === 'profile'
    ? { actor: REFERENCE_ACTORS.tiktok, input: { profiles: [ref.handle], profileScrapeSections: ['videos'], resultsPerPage: limit, commentsPerPost: 0, maxFollowersPerProfile: 0, maxFollowingPerProfile: 0 } }
    : { actor: REFERENCE_ACTORS.tiktok, input: { postURLs: [ref.url], resultsPerPage: 1, commentsPerPost: 0 } };
  if (ref.platform === 'youtube') return ref.type === 'profile'
    ? { actor: REFERENCE_ACTORS.youtube_profile, input: { channels: [ref.handle], maxResultsShorts: limit } }
    : { actor: REFERENCE_ACTORS.youtube_video, input: { startUrls: [{ url: ref.url }], maxResults: 1, maxResultsShorts: 0, maxResultStreams: 0 } };
  return null; // LinkedIn: no compliant public source configured.
}
