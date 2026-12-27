import { inspectDraft, faithful, alternatives } from '../ai/editor.mjs';
// Signal Studio 3.0 API layer. Mounted by src/server.mjs before the legacy
// router. All handlers resolve the caller's workspace + role on the server and
// check permissions before reading or writing workspace resources.
import { randomUUID } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROLES, ASSIGNABLE_ROLES, ROLE_RANK, permissionsFor, roleCan, accountTypeFor, isTeamAccountType } from './permissions.mjs';
import { loadTokenKey, tokenKeySource, encryptSecret, decryptSecret, pkcePair, sha256, randomToken } from './crypto.mjs';
import { PROVIDERS, PROVIDER_ORDER } from './providers.mjs';
import { computeContentAnalytics, selectItems, isPersonalMetric, forecastPerformance, metricValue, engagementRateOf, classifyCategory, captionOf } from './analytics.mjs';
import { metricSnapshot, reportBounds, reportPeriod } from './report-snapshot.mjs';
import { parseReferenceUrl, referenceActorPlan } from './references.mjs';
import { requestedPlatforms, local, historyEvidence } from '../v4/evidence.mjs';
import { dateRangeOf } from '../v4/insights.mjs';
import { createSyncEngine } from '../v4/sync-engine.mjs';
import { V4_COLLECTIONS } from '../v4/migrations.mjs';
import { retrieveRelevant, compactAnalytics, compactItem, mimoSystemPrompt, buildContextBlock, sanitizeUntrusted, validateGeneratedContent, estimateTokens } from './context.mjs';

export const V3_COLLECTIONS = ['workspaces', 'workspaceMembers', 'clients', 'clientAccess', 'socialConnections', 'oauthStates', 'syncJobs', 'contentAnalyses', 'referenceCollections', 'referenceItems', 'aiContexts', 'aiConversations', 'aiMessages', 'aiUsageLog', 'auditLogs', 'activityDays', ...V4_COLLECTIONS];
const CAPS = { accountSnapshots: 50000, notifications: 20000, publishingJobs: 20000, mimoActions: 20000, aiRecommendations: 20000, aiBriefs: 20000, aiMessages: 40000, aiUsageLog: 200000, auditLogs: 60000, syncJobs: 5000, contentAnalyses: 20000, aiContexts: 10000 };
const LANG = { az: 'Azerbaijani', en: 'English', ru: 'Russian' };
const COUNT_PRESETS = [10, 15, 20, 30, 50];
const MAX_SYNC_ITEMS = 100;
const STT_MAX_BYTES = 8 * 1024 * 1024;
const STT_MAX_SECONDS = 180;

export function ensureV3Collections(db) { for (const key of V3_COLLECTIONS) if (!Array.isArray(db[key])) db[key] = []; return db; }

export function createV3(ctx) {
  const { json, bodyJson, readRawBody, requireUser, rateLimited, normalizeText, persist, BASE_URL } = ctx;
  const db = () => ensureV3Collections(ctx.getDb());
  const fetchImpl = (...args) => (ctx.fetchImpl || globalThis.fetch)(...args);
  loadTokenKey({ keyFile: ctx.tokenKeyFile });
  const responseCache = new Map(); // requestId → cached AI response (idempotent retries)
  const now = () => new Date().toISOString();
  const lang = value => (['en', 'ru'].includes(String(value || '').toLowerCase()) ? String(value).toLowerCase() : 'az');
  const fail = (res, status, code, message, extra = {}) => json(res, status, { ok: false, code, message, ...extra });
  const cap = key => { const max = CAPS[key]; if (max && db()[key].length > max) db()[key] = db()[key].slice(-max); };

  // ---------------------------------------------------------------- workspaces
  function ensurePersonalWorkspace(user) {
    const d = db();
    let ws = d.workspaces.find(w => w.ownerId === user.id && w.personal);
    if (!ws) {
      ws = { id: randomUUID(), ownerId: user.id, personal: true, name: user.name ? `${user.name}` : 'İş məkanı', accountType: accountTypeFor(user.profileType), createdAt: now(), updatedAt: now() };
      d.workspaces.push(ws);
      d.workspaceMembers.push({ id: randomUUID(), workspaceId: ws.id, userId: user.id, role: 'owner', joinedAt: now(), invitedBy: user.id });
      persist();
    }
    return ws;
  }
  function membership(userId, workspaceId) { return db().workspaceMembers.find(m => m.workspaceId === workspaceId && m.userId === userId) || null; }
  function resolveWorkspace(req, user) {
    const personal = ensurePersonalWorkspace(user);
    const requested = normalizeText(req.headers['x-workspace-id'] || '', 80);
    const candidates = [requested, user.activeWorkspaceId, personal.id].filter(Boolean);
    for (const id of candidates) {
      const ws = db().workspaces.find(w => w.id === id); const member = ws && membership(user.id, ws.id);
      if (ws && member) return { ws, member };
    }
    return { ws: personal, member: membership(user.id, personal.id) };
  }
  function can(member, permission) { return Boolean(member && roleCan(member.role, permission)); }
  function auth(req, res, permission) {
    const user = requireUser(req, res); if (!user) return null;
    const { ws, member } = resolveWorkspace(req, user);
    if (permission && !can(member, permission)) { fail(res, 403, 'permission_denied', 'Bu əməliyyat üçün iş məkanında icazən yoxdur.', { requiredPermission: permission, role: member?.role || null }); return null; }
    // Carry the filter only for this request. Never mutate the persisted membership.
    const activeClientId = normalizeText(req.headers['x-client-id'] || '', 80);
    if (activeClientId && !clientAllowed(ws, member, activeClientId) && req.url !== '/api/v3/bootstrap') {
      fail(res, 403, 'client_forbidden', 'Bu müştəriyə çıxışın yoxdur.'); return null;
    }
    return { user, ws, member: { ...member, activeClientId } };
  }
  function clientIdsFor(ws, member) {
    if (!isTeamAccountType(ws.accountType) || can(member, 'clients.access_all')) return null; // null = all clients
    return new Set(db().clientAccess.filter(a => a.workspaceId === ws.id && a.userId === member.userId).map(a => a.clientId));
  }
  function clientAllowed(ws, member, clientId) {
    if (!clientId) return true;
    const client = db().clients.find(c => c.id === clientId && c.workspaceId === ws.id);
    if (!client) return false;
    const allowed = clientIdsFor(ws, member);
    return allowed === null || allowed.has(clientId);
  }
  function headerClientId(req, ws, member) {
    const clientId = normalizeText(req.headers['x-client-id'] || '', 80);
    return clientId && clientAllowed(ws, member, clientId) ? clientId : '';
  }
  // Records in a workspace. Personal workspaces also own legacy 2.0 records of
  // their owner that pre-date workspace tagging (no workspaceId field).
  function inWorkspace(record, ws) {
    if (record.workspaceId) return record.workspaceId === ws.id;
    return ws.personal && record.userId === ws.ownerId;
  }
  function visibleRecord(record, ws, member) {
    if (!inWorkspace(record, ws)) return false;
    if (!record.clientId) return true;
    const allowed = clientIdsFor(ws, member);
    return allowed === null || allowed.has(record.clientId);
  }
  function audit(ws, user, action, targetType = '', targetId = '', meta = {}) {
    db().auditLogs.push({ id: randomUUID(), workspaceId: ws.id, userId: user.id, action, targetType, targetId, meta, createdAt: now() });
    cap('auditLogs');
  }
  // Used by legacy create endpoints so new 2.0 records are attributed to the
  // active workspace and (optionally) a client the user may access.
  function stamp(req, user) {
    try { const { ws, member } = resolveWorkspace(req, user); return { workspaceId: ws.id, ...(headerClientId(req, ws, member) ? { clientId: headerClientId(req, ws, member) } : {}) }; }
    catch { return {}; }
  }

  // ------------------------------------------------------------ usage ledger
  // Credits are the billing unit: 1 credit per successful AI request. Tokens
  // are recorded separately for transparency. Plan daily limits keep the 2.0
  // rule (conversational + generation requests count); analysis requests are
  // logged but limited by rate limits as before.
  function findUsage(userId, requestId) { return requestId ? db().aiUsageLog.find(e => e.userId === userId && e.requestId === requestId && e.status === 'succeeded') : null; }
  function recordUsage({ user, req, feature, provider = 'groq', model = '', usage = null, status = 'succeeded', requestId = '', countsTowardLimit = false, credits }) {
    if (!user) return { recorded: false };
    const rid = normalizeText(requestId || req?.headers?.['x-request-id'] || '', 100) || randomUUID();
    if (status === 'succeeded' && findUsage(user.id, rid)) return { recorded: false, duplicate: true, requestId: rid };
    let wsId = '', clientId = '';
    if (req) { const s = stamp(req, user); wsId = s.workspaceId || ''; clientId = s.clientId || ''; }
    const entry = { id: randomUUID(), requestId: rid, userId: user.id, workspaceId: wsId, clientId, feature, provider, model, inputTokens: Number(usage?.prompt_tokens) || 0, outputTokens: Number(usage?.completion_tokens) || 0, credits: status === 'succeeded' ? (credits ?? 1) : 0, status, countsTowardLimit: Boolean(countsTowardLimit) && status === 'succeeded', createdAt: now() };
    db().aiUsageLog.push(entry); cap('aiUsageLog');
    if (entry.countsTowardLimit) db().aiUsage.push({ userId: user.id, at: Date.now(), plan: user.plan || 'free', feature });
    persist();
    return { recorded: true, requestId: rid, entry };
  }
  const LIMITS = { free: 10, go: 100, pro: 400 };
  function dailyUsed(user) { const cutoff = Date.now() - 86400000; return db().aiUsage.filter(i => i.userId === user.id && i.at > cutoff).length; }
  function overDailyLimit(user) { const plan = ['free', 'go', 'pro'].includes(user.plan) ? user.plan : 'free'; const used = dailyUsed(user); return used >= LIMITS[plan] ? { used, limit: LIMITS[plan], plan } : null; }

  function saveAnalysis(req, user, kind, input, result) {
    const s = stamp(req, user);
    const item = { id: randomUUID(), userId: user.id, workspaceId: s.workspaceId || '', clientId: s.clientId || '', kind, input, result, createdAt: now() };
    db().contentAnalyses.push(item); cap('contentAnalyses'); persist();
    return item;
  }

  // -------------------------------------------------------- content sources
  function inSelection(item, member) { return !member.activeClientId || item.clientId === member.activeClientId; }
  function workspaceItems(ws, member) { return db().metrics.filter(m => visibleRecord(m, ws, member) && inSelection(m, member)); }
  function platformHistory(ws, member, platform) {
    return workspaceItems(ws, member).filter(i => isPersonalMetric(i) && i.platform?.toLowerCase() === platform.toLowerCase())
      .map(i => i.platform === platform ? i : { ...i, platform });
  }
  function listSources(ws, member) {
    const items = workspaceItems(ws, member);
    const sources = [];
    for (const c of db().socialConnections.filter(c => c.workspaceId === ws.id && inSelection(c, member) && c.status !== 'revoked' && (!c.clientId || clientAllowed(ws, member, c.clientId)))) {
      const count = items.filter(i => i.socialConnectionId === c.id).length;
      sources.push({ key: `conn:${c.id}`, kind: 'oauth', platform: PROVIDERS[c.platform]?.label || c.platform, label: `${PROVIDERS[c.platform]?.label || c.platform} · ${c.handle ? `@${c.handle}` : c.name}`, itemCount: count, lastSyncAt: c.lastSyncAt || null, clientId: c.clientId || '' });
    }
    const groups = new Map();
    for (const i of items.filter(i => !i.socialConnectionId)) {
      const isPublic = String(i.source || '').startsWith('apify:');
      const author = isPublic ? (i.profileTarget || i.details?.author || 'public') : '';
      const key = isPublic ? `public:${i.platform}:${author}` : `csv:${i.platform}`;
      if (!groups.has(key)) groups.set(key, { key, kind: isPublic ? 'public' : 'import', platform: i.platform, label: isPublic ? `${i.platform} · ${author} (açıq data)` : `${i.platform} · CSV / manual`, itemCount: 0, lastSyncAt: null, clientId: i.clientId || '' });
      const g = groups.get(key); g.itemCount++; if (!g.lastSyncAt || String(i.createdAt) > g.lastSyncAt) g.lastSyncAt = i.createdAt || null;
    }
    sources.push(...groups.values());
    const platforms = [...new Set(items.map(i => i.platform))];
    for (const p of platforms) sources.push({ key: `all:${p}`, kind: 'platform', platform: p, label: `${p} · bütün mənbələr`, itemCount: items.filter(i => i.platform === p).length, lastSyncAt: null, clientId: '' });
    return sources;
  }
  function itemsForSource(ws, member, key) {
    const items = workspaceItems(ws, member);
    const [kind, a, ...rest] = String(key || '').split(':');
    if (kind === 'conn') { const c = db().socialConnections.find(x => x.id === a && x.workspaceId === ws.id); if (!c || (c.clientId && !clientAllowed(ws, member, c.clientId))) return null; return items.filter(i => i.socialConnectionId === a); }
    if (kind === 'public') { const author = rest.join(':'); return items.filter(i => !i.socialConnectionId && i.platform === a && String(i.source || '').startsWith('apify:') && (i.profileTarget || i.details?.author || 'public') === author); }
    if (kind === 'csv') return items.filter(i => !i.socialConnectionId && i.platform === a && !String(i.source || '').startsWith('apify:'));
    if (kind === 'all') return items.filter(i => i.platform === a);
    return null;
  }
  function sourceLabel(ws, member, key) { return listSources(ws, member).find(s => s.key === key)?.label || key; }

  // -------------------------------------------------------------- connections
  const redirectUri = platform => `${BASE_URL}/api/oauth/${platform}/callback`;
  function safeConnection(c) {
    const { tokens, ...rest } = c; // tokens never leave the server
    return { ...rest, scopes: c.scopes || [] };
  }
  function readTokens(c) { return c.tokens ? JSON.parse(decryptSecret(c.tokens)) : null; }
  function writeTokens(c, tokens) { c.tokens = encryptSecret(JSON.stringify(tokens)); c.tokenExpiresAt = tokens.expiresAt || null; }
  async function freshTokens(c) {
    const provider = PROVIDERS[c.platform];
    let tokens = readTokens(c);
    if (!tokens?.accessToken) throw Object.assign(new Error('Bağlantı tokeni tapılmadı. Hesabı yenidən qoş.'), { status: 401, code: 'reauth_required' });
    const windowMs = provider.refreshWindowMs || 60000;
    if (tokens.expiresAt && tokens.expiresAt < Date.now() + windowMs) {
      try { tokens = await provider.refresh(tokens, fetchImpl); writeTokens(c, tokens); c.status = 'connected'; c.tokenRefreshedAt = now(); persist(); }
      catch (error) {
        // Still valid for now (refreshed early) → keep using it; only expire when it really is.
        if (tokens.expiresAt > Date.now() + 60000) return tokens;
        c.status = 'expired'; c.lastError = 'token_expired'; persist(); throw Object.assign(new Error('Bağlantının müddəti bitib. Hesabı yenidən qoş.'), { status: 401, code: 'reauth_required' }); }
    }
    return tokens;
  }

  async function oauthCallback(req, res, url, platform) {
    const provider = PROVIDERS[platform];
    const back = async (status, extra = '') => { if(ctx.flushPersistence)await ctx.flushPersistence(); res.writeHead(303, { Location: `/?connection=${encodeURIComponent(platform)}&status=${encodeURIComponent(status)}${extra}`, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' }); res.end(); };
    if (!provider) return back('unknown_platform');
    const user = ctx.getSessionUser(req);
    const stateRaw = normalizeText(url.searchParams.get('state') || '', 300);
    const d = db();
    d.oauthStates = d.oauthStates.filter(s => s.expiresAt > Date.now());
    const stateRecord = stateRaw ? d.oauthStates.find(s => s.stateHash === sha256(stateRaw) && s.platform === platform) : null;
    if (!stateRecord) { persist(); return back('invalid_state'); }
    d.oauthStates = d.oauthStates.filter(s => s !== stateRecord); persist(); // one-time use
    if (!user || user.id !== stateRecord.userId) return back('session_mismatch');
    if (url.searchParams.get('error')) return back('denied');
    const code = normalizeText(url.searchParams.get('code') || '', 2000);
    if (!code) return back('missing_code');
    const ws = d.workspaces.find(w => w.id === stateRecord.workspaceId); const member = ws && membership(user.id, ws.id);
    if (!ws || !can(member, 'social.connect')) return back('permission_denied');
    try {
      const verifier = stateRecord.verifier ? decryptSecret(stateRecord.verifier) : '';
      const tokens = await provider.exchangeCode({ code, verifier, redirectUri: redirectUri(platform) }, fetchImpl);
      if (!tokens.accessToken) throw Object.assign(new Error('Token alınmadı.'), { code: 'token_missing' });
      const profile = await provider.fetchProfile(tokens, fetchImpl);
      if (profile.pageToken) { tokens.pageToken = profile.pageToken; delete profile.pageToken; }
      let c = d.socialConnections.find(x => x.workspaceId === ws.id && x.platform === platform && x.accountId === String(profile.accountId));
      if (!c) { c = { id: randomUUID(), workspaceId: ws.id, clientId: stateRecord.clientId || '', userId: user.id, platform, createdAt: now() }; d.socialConnections.push(c); }
      Object.assign(c, { status: 'connected', accountId: String(profile.accountId), handle: profile.handle || '', name: profile.name || provider.label, avatarUrl: profile.avatarUrl || '', meta: profile.meta || {}, scopes: String(tokens.scope || provider.scopes.join(' ')).split(/[ ,]+/).filter(Boolean), lastError: '', updatedAt: now() });
      writeTokens(c, tokens);
      if (c.autoSync === undefined) c.autoSync = true; if (!c.syncLimit) c.syncLimit = 50;
      audit(ws, user, 'social.connected', 'social_connection', c.id, { platform });
      persist();
      // Automatic initial sync: the user never has to re-enter data after connecting.
      const initial = engine.request(c, { reason: 'initial', limit: c.syncLimit, userId: user.id });
      return back('connected', `&id=${encodeURIComponent(c.id)}${initial ? `&job=${encodeURIComponent(initial.id)}` : ''}`);
    } catch (error) {
      console.error(`OAuth ${platform} callback failed:`, error.code || 'error', String(error.message || '').slice(0, 160));
      return back(error.code === 'youtube_channel_missing' || error.code === 'facebook_page_missing' ? error.code : 'exchange_failed');
    }
  }

  async function runSync(job, c, { limit, from, to }) {
    const provider = PROVIDERS[c.platform];
    const d = db();
    job.status = 'running'; job.startedAt = now(); persist();
    try {
      const tokens = await freshTokens(c);
      const rows = await provider.fetchContent(tokens, c, { limit, onProgress: (done, total) => { job.fetched = done; job.progress = Math.min(90, Math.round(done / Math.max(1, total) * 90)); } }, fetchImpl);
      const fromTs = from ? Date.parse(from) : NaN; const toTs = to ? Date.parse(to) + 86399999 : NaN;
      const filtered = rows.filter(r => { const t = Date.parse(r.publishedAt || ''); return (!Number.isFinite(fromTs) || t >= fromTs) && (!Number.isFinite(toTs) || t <= toTs); });
      let imported = 0, updated = 0;
      const index = new Map(d.metrics.filter(m => m.socialConnectionId === c.id).map(m => [m.externalId, m]));
      for (const row of filtered) {
        const existing = row.externalId && index.get(row.externalId);
        if (existing) { Object.assign(existing, { ...row, details: { ...existing.details, ...row.details, transcript: existing.details?.transcript || '' }, updatedAt: now() }); updated++; continue; }
        const item = { id: randomUUID(), userId: c.userId, workspaceId: c.workspaceId, ...(c.clientId ? { clientId: c.clientId } : {}), socialConnectionId: c.id, source: `oauth:${c.platform}`, createdAt: now(), ...row };
        d.metrics.push(item); index.set(row.externalId, item); imported++;
      }
      Object.assign(job, { progress: 95, fetched: rows.length, inRange: filtered.length, imported, updated });
      delete job.snapshotError;
      // Account-level snapshot (followers etc.) for follower growth. Optional:
      // a platform that does not return a value stores null, never 0.
      if (provider.fetchAccountInsights) {
        try {
          const ins = await provider.fetchAccountInsights(tokens, c, fetchImpl);
          d.accountSnapshots.push({ id: randomUUID(), connectionId: c.id, workspaceId: c.workspaceId, clientId: c.clientId || '', platform: c.platform, capturedAt: now(), followers: ins.followers ?? null, mediaCount: ins.mediaCount ?? null, audience: ins.audience || null, daily: ins.daily || null });
          cap('accountSnapshots');
          if (ins.followers !== null && ins.followers !== undefined) c.followers = ins.followers;
          if (ins.avatarUrl) c.avatarUrl = ins.avatarUrl;
        } catch (error) { job.snapshotError = error.code || 'snapshot_failed'; }
      }
      for (const hook of hooks.afterSync) { try { await hook({ job, connection: c, imported, updated }); } catch (error) { console.error('afterSync hook failed:', error?.code || error?.message || error); } }
      Object.assign(job, { status: 'done', progress: 100, finishedAt: now(), error: undefined, message: undefined });
      Object.assign(c, { lastSyncAt: now(), lastSyncStatus: 'ok', lastError: '' });
    } catch (error) {
      Object.assign(job, { status: 'failed', error: error.code || 'sync_failed', message: error.status ? error.message : 'Sinxronizasiya tamamlanmadı.', finishedAt: now() });
      Object.assign(c, { lastSyncStatus: 'failed', lastError: error.code || 'sync_failed' });
      if (error.code === 'reauth_required' || error.code === 'provider_auth_failed') c.status = 'expired';
      for (const hook of hooks.afterSyncFailed) { try { await hook({ job, connection: c, error }); } catch { /* notifications are best effort */ } }
    }
    persist();
  }
  const hooks = { afterSync: [], afterSyncFailed: [] };
  const engine = createSyncEngine({ db, persist, runSync, providers: PROVIDERS, now, randomId: randomUUID, options: ctx.syncOptions || {} });

  // ------------------------------------------------------------- AI helpers
  async function groq(messages, { json: wantJson = false, temperature = 0.4, maxTokens = 1600 } = {}) {
    if (!ctx.groqChat) throw Object.assign(new Error('AI xidməti hazırda əlçatan deyil.'), { status: 503, code: 'ai_not_configured' });
    return ctx.groqChat({ messages, json: wantJson, temperature, maxTokens });
  }
  function profileFor(user, ws) {
    const kit = db().brandKits.find(k => k.userId === user.id) || null;
    return { accountType: ws.accountType, profileType: user.profileType || 'creator', workspace: ws.personal ? 'personal' : ws.name, brand: kit ? { name: sanitizeUntrusted(kit.brandName, 120), sector: sanitizeUntrusted(kit.sector, 100), audience: sanitizeUntrusted(kit.audience, 300), voice: sanitizeUntrusted(kit.voice, 400), preferredWords: sanitizeUntrusted(kit.preferredWords, 200), avoidWords: sanitizeUntrusted(kit.avoidWords, 200) } : null };
  }
  function contextFor(user, ws, contextId) {
    if (!contextId) return null;
    const c = db().aiContexts.find(x => x.id === contextId && x.userId === user.id && x.workspaceId === ws.id);
    return c || null;
  }
  // Explicit selections always win, including reference-only contexts. A stale
  // selection must never silently expand to every account in the workspace.
  function mimoSelection({ user, ws, member, input, convo, language, limit }) {
    const clientId = member.activeClientId || '';
    const contextId = normalizeText(input.contextId || convo?.contextId || '', 80);
    const context = contextFor(user, ws, contextId);
    if ((contextId && (!context || (context.clientId || '') !== clientId)) ||
        (convo && (convo.clientId || '') !== clientId)) return null;
    let records = [];
    if (context?.sourceKey) {
      const allowed = new Set(context.itemIds);
      records = (itemsForSource(ws, member, context.sourceKey) || []).filter(i => allowed.has(i.id));
    } else if (!context && input.useHistory !== false && convo?.useHistory !== false) {
      records = workspaceItems(ws, member);
    }
    const platforms = requestedPlatforms(input.message);
    if (platforms.length) records = records.filter(i => platforms.includes(i.platform));
    // Keep conversational excerpts bounded. Numeric answers must cover every
    // record in the report, even for large CSVs and high-volume accounts.
    const items = limit ? selectItems(records, { limit }) : records;
    const range = dateRangeOf(items);
    const count = items.length;
    const origins = [...new Set(items.map(i => i.profileTarget ? `${i.platform} · ${i.profileTarget}` :
      `${i.platform} · ${i.socialConnectionId ? 'OAuth' : 'CSV'}`))];
    const label = count ? [origins.slice(0,5).join(', ') + (origins.length > 5 ? ' …' : ''),
      `${count}${records.length > count ? '/' + records.length : ''} ${local(language,'kontent','posts','публикаций')}`,
      range && `${range.from.slice(0,10)} → ${range.to.slice(0,10)}`].filter(Boolean).join(' · ') :
      context && !context.sourceKey ? context.label : local(language,'Data yoxdur','No data','Нет данных');
    return { items, context, clientId, source: count || context ? { label, sourceKey: context?.sourceKey || 'workspace',
      itemCount: count, from: range?.from || null, to: range?.to || null } : null };
  }
  function referencesFor(ws, member, ids = []) {
    return db().referenceItems.filter(r => ids.includes(r.id) && inSelection(r, member) && r.workspaceId === ws.id && (!r.clientId || clientAllowed(ws, member, r.clientId))).map(r => ({ id: r.id, platform: r.platform, type: r.type, url: r.url, handle: r.handle, analysis: r.analysis?.ai || null, stats: r.analysis?.stats ? compactAnalytics(r.analysis.stats, { maxGroups: 5 }) : null, samples: (r.items || []).slice(0, 4).map(i => ({ caption: sanitizeUntrusted(captionOf(i), 400), transcript: sanitizeUntrusted(i.details?.transcript, 500) })) }));
  }
  // Best posting window from the user's own data (never from model guesses).
  function postingWindow(analytics) {
    const out = [];
    for (const [platform, p] of Object.entries(analytics?.byPlatform || {})) {
      const best = (list) => list.filter(g => g.erCount >= 2 && g.medianEngagementRate !== null).sort((a, b) => b.medianEngagementRate - a.medianEngagementRate)[0];
      const day = best(p.weekdays || []); const hour = best(p.hours || []);
      if (day || hour) out.push({ platform, weekday: day?.key || null, hourBucketUTC: hour?.key || null, basedOnPosts: p.sampleSize });
    }
    return out;
  }

  // ------------------------------------------------------------ guided flow
  const GUIDED_STEPS = ['account', 'goal', 'topic', 'usePrevious', 'format'];
  const GOALS = [['engagement', 'Qarşılıqlı əlaqə'], ['reach', 'Daha çox insana çatmaq'], ['followers', 'İzləyici artımı'], ['leads', 'Müraciət / satış'], ['awareness', 'Brend tanınması'], ['education', 'Auditoriyanı maarifləndirmək']];
  const FORMATS = [['short_video', 'Qısa video (Reels/Shorts/TikTok)'], ['carousel', 'Carousel'], ['single_post', 'Tək post'], ['long_video', 'Uzun video'], ['text_post', 'Mətn paylaşımı (LinkedIn)']];
  function guidedQuestion(step, { ws, member, user, state }) {
    if (step === 'account') {
      const sources = listSources(ws, member).filter(s => s.kind !== 'platform' && s.itemCount > 0);
      return { step, question: 'Hansı sosial media hesabın üçün kontent hazırlayırıq?', options: [...sources.slice(0, 6).map(s => ({ value: s.key, label: s.label })), { value: 'none', label: 'Hələ hesab qoşmamışam' }] };
    }
    if (step === 'goal') return { step, question: 'Hansı məqsədə çatmaq istəyirsən?', options: GOALS.map(([value, label]) => ({ value, label })) };
    if (step === 'topic') {
      const kit = db().brandKits.find(k => k.userId === user.id);
      const opts = [];
      if (kit?.sector) opts.push({ value: kit.sector, label: kit.sector });
      const ctxRec = state.contextId && db().aiContexts.find(c => c.id === state.contextId);
      for (const p of Object.values(ctxRec?.analytics?.byPlatform || {})) for (const cat of (p.categories || []).slice(0, 3)) if (cat.key !== 'other') opts.push({ value: cat.key, label: cat.key.replace(/_/g, ' ') });
      return { step, question: 'Hansı mövzu və ya fəaliyyət istiqamətinə fokuslanaq?', options: [...new Map(opts.map(o => [o.value, o])).values()].slice(0, 5), freeText: true };
    }
    if (step === 'usePrevious') return { step, question: 'Əvvəlki kontentlərindən istifadə edəkmi?', options: [{ value: 'yes', label: 'Bəli, datama əsaslan' }, { value: 'no', label: 'Xeyr, sıfırdan başla' }] };
    if (step === 'format') return { step, question: 'Hansı formatda kontent hazırlayaq?', options: FORMATS.map(([value, label]) => ({ value, label })) };
    return null;
  }
  function knownGuidedAnswers({ ws, member, user, context }) {
    const known = {};
    if (context?.sourceKey) { known.account = context.sourceKey; known.usePrevious = 'yes'; }
    else {
      const sources = listSources(ws, member).filter(s => s.kind !== 'platform' && s.itemCount > 0);
      if (!sources.length) { known.account = 'none'; known.usePrevious = 'no'; }
    }
    if (context?.goal) known.goal = context.goal;
    return known;
  }
  async function generateGuided({ req, user, ws, member, convo, language, refine = '' }) {
    const a = convo.guided.answers;
    let analytics = null; let snippets = []; let label = '';
    const context = contextFor(user, ws, convo.contextId);
    if (a.usePrevious === 'yes' && a.account && a.account !== 'none') {
      const items = itemsForSource(ws, member, a.account) || [];
      const chosen = context?.itemIds?.length ? items.filter(i => context.itemIds.includes(i.id)) : selectItems(items, { limit: 50 });
      if (chosen.length) {
        analytics = compactAnalytics(computeContentAnalytics(chosen));
        snippets = retrieveRelevant(chosen, `${a.topic} ${a.goal}`, { budgetTokens: 1800 }).snippets;
        label = context?.label || `${sourceLabel(ws, member, a.account)} · ${chosen.length} kontent`;
      }
    }
    const references = referencesFor(ws, member, context?.referenceIds || []);
    const windows = analytics ? postingWindow(analytics) : [];
    const system = `${mimoSystemPrompt(LANG[language])}\nReturn ONLY a JSON object with keys: idea, alternatives (array of 2-3 strings), title, hook, script (array of {scene, visual, voiceover, onScreenText}), caption, cta, hashtags (array), format, strategy, rationale, dataUsed (array of short strings naming which statistics or references you relied on). Posting time must NOT be invented: the server attaches it separately.`;
    const userMsg = [
      buildContextBlock({ profile: profileFor(user, ws), context: label ? { label, sourceKey: a.account, itemCount: analytics?.sampleSize } : null, analytics, snippets, references }),
      `BRIEF: ${JSON.stringify({ goal: a.goal, topic: sanitizeUntrusted(a.topic, 300), format: a.format, useHistory: a.usePrevious === 'yes' && Boolean(analytics) })}`,
      refine ? `REVISION REQUEST FROM USER: ${sanitizeUntrusted(refine, 800)}\nPREVIOUS RESULT: ${JSON.stringify(convo.guided.result || {})}` : '',
      analytics ? 'Personalise using what worked in STATISTICS (hooks, formats, durations, hashtags, categories). In dataUsed name the concrete statistics.' : 'There is no historical data: give a solid general recommendation and say in rationale that it is not based on account data.'
    ].filter(Boolean).join('\n\n');
    const result = await groq([{ role: 'system', content: system }, { role: 'user', content: userMsg }], { json: true, temperature: 0.7, maxTokens: 2200 });
    const content = validateGeneratedContent(result.parsed);
    content.postingTime = windows.length ? { basis: 'own_data', windows } : { basis: 'no_data', windows: [] };
    content.sources = { label: label || null, sampleSize: analytics?.sampleSize || 0, references: references.map(r => r.url) };
    return { content, usage: result.usage, model: result.model };
  }

  // ---------------------------------------------------------------- routing
  const routes = [];
  const route = (method, pattern, handler) => { const keys = []; const re = new RegExp(`^${pattern.replace(/:[a-zA-Z]+/g, m => { keys.push(m.slice(1)); return '([^/]+)'; })}$`); routes.push({ method, re, keys, handler }); };

  route('GET', '/api/v3/bootstrap', async (req, res) => {
    const a = auth(req, res); if (!a) return;
    const { user, ws, member } = a;
    const workspaces = db().workspaceMembers.filter(m => m.userId === user.id).map(m => { const w = db().workspaces.find(x => x.id === m.workspaceId); return w ? { id: w.id, name: w.name, accountType: w.accountType, personal: Boolean(w.personal), role: m.role, isOwner: w.ownerId === user.id } : null; }).filter(Boolean);
    const allowed = clientIdsFor(ws, member);
    const clients = db().clients.filter(c => c.workspaceId === ws.id && c.status !== 'archived' && (allowed === null || allowed.has(c.id))).map(c => ({ id: c.id, name: c.name }));
    return json(res, 200, { ok: true, version: '6.0.0', superAdmin: Boolean(ctx.isSuperAdmin?.(user)), workspace: { id: ws.id, name: ws.name, accountType: ws.accountType, personal: Boolean(ws.personal), isTeam: isTeamAccountType(ws.accountType) }, role: member.role, permissions: permissionsFor(member.role), workspaces, clients, features: { ai: Boolean(ctx.groqChat), speechToText: Boolean(ctx.transcribe), apify: Boolean(ctx.apifyConfigured), oauth: Object.fromEntries(PROVIDER_ORDER.map(p => [p, PROVIDERS[p].configured()])), tokenStorage: tokenKeySource() }, superAdmin: ctx.isSuperAdmin(user) });
  });

  route('GET', '/api/v3/onboarding', async (req, res) => {
    const a = auth(req, res); if (!a) return; const { user, ws, member } = a; const d = db();
    const items = workspaceItems(ws, member);
    const steps = [
      { key: 'account_type', done: true, view: 'settings' },
      { key: 'connect', done: d.socialConnections.some(c => c.workspaceId === ws.id && c.status === 'connected') || items.length > 0, view: 'connections' },
      { key: 'sync', done: items.length > 0, view: 'connections' },
      { key: 'analyze', done: d.contentAnalyses.some(x => x.userId === user.id) || d.aiContexts.some(x => x.userId === user.id), view: 'predictor' },
      { key: 'mimo', done: d.aiConversations.some(x => x.userId === user.id), view: 'assistant' },
      { key: 'plan', done: d.calendar.some(x => x.userId === user.id), view: 'calendar' }
    ];
    return json(res, 200, { ok: true, accountType: ws.accountType, steps, completed: steps.filter(s => s.done).length, total: steps.length });
  });

  // Workspace management ------------------------------------------------------
  route('GET', '/api/v3/workspaces', async (req, res) => { const a = auth(req, res); if (!a) return; return json(res, 200, { ok: true, items: db().workspaceMembers.filter(m => m.userId === a.user.id).map(m => ({ ...db().workspaces.find(w => w.id === m.workspaceId), role: m.role })).filter(w => w.id) }); });
  route('POST', '/api/v3/workspaces/:id/activate', async (req, res, p) => {
    const user = requireUser(req, res); if (!user) return;
    const ws = db().workspaces.find(w => w.id === p.id); if (!ws || !membership(user.id, ws.id)) return fail(res, 404, 'not_found', 'İş məkanı tapılmadı.');
    user.activeWorkspaceId = ws.id; persist(); return json(res, 200, { ok: true, workspaceId: ws.id });
  });
  route('PATCH', '/api/v3/workspace', async (req, res) => {
    const a = auth(req, res, 'workspace.manage'); if (!a) return; const { user, ws } = a;
    const input = await bodyJson(req, 8 * 1024);
    if (input.name !== undefined) { const name = normalizeText(input.name, 120); if (name.length < 2) return fail(res, 400, 'invalid_name', 'Ad ən azı 2 simvol olmalıdır.'); ws.name = name; }
    if (input.accountType !== undefined) {
      if (!['individual', 'agency', 'business'].includes(input.accountType)) return fail(res, 400, 'invalid_account_type', 'Hesab tipi düzgün deyil.');
      ws.accountType = input.accountType;
      if (ws.personal && ws.ownerId === user.id) user.profileType = input.accountType === 'agency' ? 'agency' : input.accountType === 'business' ? 'company' : (['creator', 'personal_brand', 'freelancer'].includes(user.profileType) ? user.profileType : 'creator');
    }
    ws.updatedAt = now(); audit(ws, user, 'workspace.updated', 'workspace', ws.id, { accountType: ws.accountType }); persist();
    return json(res, 200, { ok: true, workspace: ws, user: ctx.safeUser(user) });
  });
  route('GET', '/api/v3/workspace/members', async (req, res) => {
    const a = auth(req, res, 'members.view'); if (!a) return; const { ws } = a;
    const items = db().workspaceMembers.filter(m => m.workspaceId === ws.id).map(m => { const u = db().users.find(x => x.id === m.userId); return { userId: m.userId, name: u?.name || '—', username: u?.username || '', role: m.role, joinedAt: m.joinedAt, clientIds: db().clientAccess.filter(c => c.workspaceId === ws.id && c.userId === m.userId).map(c => c.clientId) }; });
    return json(res, 200, { ok: true, items, roles: ROLES, assignableRoles: ASSIGNABLE_ROLES, matrix: Object.fromEntries(ROLES.map(r => [r, permissionsFor(r)])) });
  });
  function setClientAccess(ws, userId, clientIds, actor) {
    const valid = (Array.isArray(clientIds) ? clientIds : []).map(String).filter(id => db().clients.some(c => c.id === id && c.workspaceId === ws.id));
    db().clientAccess = db().clientAccess.filter(c => !(c.workspaceId === ws.id && c.userId === userId));
    for (const clientId of new Set(valid)) db().clientAccess.push({ workspaceId: ws.id, clientId, userId, grantedBy: actor.id, createdAt: now() });
    return valid;
  }
  route('POST', '/api/v3/workspace/members', async (req, res) => {
    const a = auth(req, res, 'members.manage'); if (!a) return; const { user, ws, member } = a;
    if (!isTeamAccountType(ws.accountType)) return fail(res, 409, 'personal_workspace', 'Şəxsi iş məkanına komanda üzvü əlavə edilmir. Hesab tipini agentlik və ya biznes et.');
    const input = await bodyJson(req, 8 * 1024);
    const username = normalizeText(input.username, 32).toLowerCase().replace(/^@/, '');
    const role = ASSIGNABLE_ROLES.includes(input.role) ? input.role : 'content_creator';
    if (ROLE_RANK[role] >= ROLE_RANK[member.role]) return fail(res, 403, 'role_too_high', 'Öz rolundan yüksək və ya bərabər rol təyin edə bilməzsən.');
    const target = db().users.find(u => (u.username || '').toLowerCase() === username && u.verified);
    if (!target) return fail(res, 404, 'user_not_found', 'Bu istifadəçi adı ilə təsdiqlənmiş hesab tapılmadı.');
    if (membership(target.id, ws.id)) return fail(res, 409, 'already_member', 'Bu istifadəçi artıq iş məkanındadır.');
    db().workspaceMembers.push({ id: randomUUID(), workspaceId: ws.id, userId: target.id, role, joinedAt: now(), invitedBy: user.id });
    const clientIds = setClientAccess(ws, target.id, input.clientIds, user);
    audit(ws, user, 'member.added', 'user', target.id, { role, clientIds }); persist();
    return json(res, 201, { ok: true, member: { userId: target.id, name: target.name, username: target.username, role, clientIds } });
  });
  route('PATCH', '/api/v3/workspace/members/:userId', async (req, res, p) => {
    const a = auth(req, res, 'permissions.manage'); if (!a) return; const { user, ws, member } = a;
    const target = membership(p.userId, ws.id);
    if (!target) return fail(res, 404, 'not_found', 'Üzv tapılmadı.');
    if (target.role === 'owner' || p.userId === user.id || ROLE_RANK[target.role] >= ROLE_RANK[member.role]) return fail(res, 403, 'permission_denied', 'Bu üzvün rolunu dəyişmək icazən yoxdur.');
    const input = await bodyJson(req, 8 * 1024);
    if (input.role !== undefined) { if (!ASSIGNABLE_ROLES.includes(input.role) || ROLE_RANK[input.role] >= ROLE_RANK[member.role]) return fail(res, 400, 'invalid_role', 'Rol seçimi düzgün deyil.'); target.role = input.role; }
    let clientIds; if (input.clientIds !== undefined) clientIds = setClientAccess(ws, p.userId, input.clientIds, user);
    audit(ws, user, 'member.updated', 'user', p.userId, { role: target.role, clientIds }); persist();
    return json(res, 200, { ok: true, member: { userId: p.userId, role: target.role, clientIds } });
  });
  route('DELETE', '/api/v3/workspace/members/:userId', async (req, res, p) => {
    const user = requireUser(req, res); if (!user) return;
    const { ws, member } = resolveWorkspace(req, user);
    const target = membership(p.userId, ws.id);
    if (!target) return fail(res, 404, 'not_found', 'Üzv tapılmadı.');
    const self = p.userId === user.id;
    if (target.role === 'owner') return fail(res, 400, 'owner_cannot_leave', 'İş məkanının sahibi çıxarıla bilməz.');
    if (!self && (!can(member, 'members.manage') || ROLE_RANK[target.role] >= ROLE_RANK[member.role])) return fail(res, 403, 'permission_denied', 'Bu üzvü çıxarmaq icazən yoxdur.');
    db().workspaceMembers = db().workspaceMembers.filter(m => m !== target);
    db().clientAccess = db().clientAccess.filter(c => !(c.workspaceId === ws.id && c.userId === p.userId));
    const removed = db().users.find(u => u.id === p.userId); if (removed?.activeWorkspaceId === ws.id) removed.activeWorkspaceId = '';
    audit(ws, user, self ? 'member.left' : 'member.removed', 'user', p.userId); persist();
    return json(res, 200, { ok: true });
  });

  // Clients -------------------------------------------------------------------
  route('GET', '/api/v3/clients', async (req, res) => {
    const a = auth(req, res); if (!a) return; const { ws, member } = a; const allowed = clientIdsFor(ws, member);
    return json(res, 200, { ok: true, items: db().clients.filter(c => c.workspaceId === ws.id && (allowed === null || allowed.has(c.id))) });
  });
  route('POST', '/api/v3/clients', async (req, res) => {
    const a = auth(req, res, 'clients.manage'); if (!a) return; const { user, ws } = a;
    if (!isTeamAccountType(ws.accountType)) return fail(res, 409, 'personal_workspace', 'Müştəri idarəetməsi agentlik və biznes iş məkanlarında mövcuddur.');
    const input = await bodyJson(req, 8 * 1024); const name = normalizeText(input.name, 120);
    if (name.length < 2) return fail(res, 400, 'invalid_name', 'Müştəri adı ən azı 2 simvol olmalıdır.');
    const client = { id: randomUUID(), workspaceId: ws.id, name, notes: normalizeText(input.notes, 600), status: 'active', createdBy: user.id, createdAt: now() };
    db().clients.push(client); audit(ws, user, 'client.created', 'client', client.id, { name }); persist();
    return json(res, 201, { ok: true, item: client });
  });
  route('PATCH', '/api/v3/clients/:id', async (req, res, p) => {
    const a = auth(req, res, 'clients.manage'); if (!a) return; const { user, ws } = a;
    const client = db().clients.find(c => c.id === p.id && c.workspaceId === ws.id); if (!client) return fail(res, 404, 'not_found', 'Müştəri tapılmadı.');
    const input = await bodyJson(req, 8 * 1024);
    if (input.name !== undefined) { const name = normalizeText(input.name, 120); if (name.length >= 2) client.name = name; }
    if (input.notes !== undefined) client.notes = normalizeText(input.notes, 600);
    if (input.status !== undefined && ['active', 'archived'].includes(input.status)) client.status = input.status;
    audit(ws, user, 'client.updated', 'client', client.id); persist();
    return json(res, 200, { ok: true, item: client });
  });

  // Social connections --------------------------------------------------------
  route('GET', '/api/v3/connections', async (req, res) => {
    const a = auth(req, res, 'social.view'); if (!a) return; const { ws, member } = a;
    const connections = db().socialConnections.filter(c => c.workspaceId === ws.id && c.status !== 'revoked' && (!c.clientId || clientAllowed(ws, member, c.clientId))).map(c => ({ ...safeConnection(c), itemCount: db().metrics.filter(m => m.socialConnectionId === c.id).length }));
    const providers = PROVIDER_ORDER.map(key => { const p = PROVIDERS[key]; return { platform: key, label: p.label, configured: p.configured(), contentSupport: p.contentSupport, scopes: p.scopes, scopeLabels: p.scopeLabels, reviewNote: p.reviewNote, readOnly: true, publicDataAvailable: Boolean(ctx.apifyConfigured) && !['linkedin','pinterest'].includes(key), ...(can(member, 'social.connect') ? { requiredEnv: p.envVars, redirectUri: redirectUri(key) } : {}) }; });
    return json(res, 200, { ok: true, providers, connections, countPresets: COUNT_PRESETS, maxItems: MAX_SYNC_ITEMS, canConnect: can(member, 'social.connect'), tokenStorage: tokenKeySource() });
  });
  route('POST', '/api/v3/connections/:platform/start', async (req, res, p) => {
    const a = auth(req, res, 'social.connect'); if (!a) return; const { user, ws, member } = a;
    const provider = PROVIDERS[p.platform]; if (!provider) return fail(res, 404, 'unknown_platform', 'Platforma tanınmadı.');
    if (!provider.configured()) return fail(res, 409, 'provider_not_configured', `${provider.label} bağlantısı üçün server konfiqurasiyası tələb olunur.`, { requiredEnv: provider.envVars });
    if (rateLimited(req, `oauth-start:${user.id}`, 20, 15 * 60 * 1000)) return fail(res, 429, 'rate_limited', 'Çox sayda bağlantı cəhdi. Bir az sonra yenidən yoxla.');
    const input = await bodyJson(req, 4 * 1024);
    const clientId = normalizeText(input.clientId, 80);
    if (clientId && !clientAllowed(ws, member, clientId)) return fail(res, 403, 'client_forbidden', 'Bu müştəriyə çıxışın yoxdur.');
    const state = randomToken(32); const pkce = provider.pkce ? pkcePair() : null;
    db().oauthStates = db().oauthStates.filter(s => s.expiresAt > Date.now());
    db().oauthStates.push({ stateHash: sha256(state), userId: user.id, workspaceId: ws.id, clientId, platform: p.platform, verifier: pkce ? encryptSecret(pkce.verifier) : '', createdAt: Date.now(), expiresAt: Date.now() + 10 * 60 * 1000 });
    persist();
    return json(res, 200, { ok: true, authorizeUrl: provider.authorizeUrl({ state, challenge: pkce?.challenge, redirectUri: redirectUri(p.platform) }), scopes: provider.scopeLabels, expiresInSeconds: 600 });
  });
  route('POST', '/api/v3/connections/:id/sync', async (req, res, p) => {
    const a = auth(req, res, 'social.connect'); if (!a) return; const { user, ws, member } = a;
    const c = db().socialConnections.find(x => x.id === p.id && x.workspaceId === ws.id && x.status !== 'revoked');
    if (!c || (c.clientId && !clientAllowed(ws, member, c.clientId))) return fail(res, 404, 'not_found', 'Bağlantı tapılmadı.');
    if (PROVIDERS[c.platform]?.contentSupport !== 'supported') return fail(res, 409, 'platform_approval_required', 'Bu platforma üzrə kontent statistikası üçün platforma təsdiqi gözlənilir.');
    if (engine.inFlight(c.id)) return fail(res, 409, 'sync_in_progress', 'Bu hesab üçün sinxronizasiya artıq gedir.');
    if (rateLimited(req, `sync:${c.id}`, 6, 60 * 60 * 1000)) return fail(res, 429, 'rate_limited', 'Bu hesab üçün saatlıq sinxronizasiya limiti dolub.');
    const input = await bodyJson(req, 4 * 1024);
    const limit = Math.max(1, Math.min(MAX_SYNC_ITEMS, Math.round(Number(input.limit) || 20)));
    const from = /^\d{4}-\d{2}-\d{2}$/.test(input.from || '') ? input.from : ''; const to = /^\d{4}-\d{2}-\d{2}$/.test(input.to || '') ? input.to : '';
    const job = engine.createJob(c, { limit, from, to, reason: 'manual', userId: user.id }); cap('syncJobs');
    audit(ws, user, 'social.sync_started', 'social_connection', c.id, { limit, from, to });
    engine.enqueue(job, c, { limit, from, to });
    return json(res, 202, { ok: true, job });
  });
  route('GET', '/api/v3/sync-jobs/:id', async (req, res, p) => {
    const a = auth(req, res, 'social.view'); if (!a) return;
    const job = db().syncJobs.find(j => j.id === p.id && j.workspaceId === a.ws.id); if (!job) return fail(res, 404, 'not_found', 'Sinxronizasiya tapılmadı.');
    return json(res, 200, { ok: true, job });
  });
  route('GET', '/api/v3/connections/:id/sync-jobs', async (req, res, p) => {
    const a = auth(req, res, 'social.view'); if (!a) return; const { ws, member } = a;
    const c = db().socialConnections.find(x => x.id === p.id && x.workspaceId === ws.id);
    if (!c || (c.clientId && !clientAllowed(ws, member, c.clientId))) return fail(res, 404, 'not_found', 'Bağlantı tapılmadı.');
    const items = db().syncJobs.filter(j => j.connectionId === c.id).sort((x, y) => String(y.createdAt).localeCompare(String(x.createdAt))).slice(0, 20);
    const snapshots = db().accountSnapshots.filter(s => s.connectionId === c.id).slice(-30).map(({ audience, daily, ...rest }) => rest);
    return json(res, 200, { ok: true, items, snapshots, autoSync: c.autoSync !== false, syncLimit: c.syncLimit || 50, intervalHours: engine.config.intervalHours });
  });
  route('PATCH', '/api/v3/connections/:id/settings', async (req, res, p) => {
    const a = auth(req, res, 'social.connect'); if (!a) return; const { user, ws, member } = a;
    const c = db().socialConnections.find(x => x.id === p.id && x.workspaceId === ws.id);
    if (!c || (c.clientId && !clientAllowed(ws, member, c.clientId))) return fail(res, 404, 'not_found', 'Bağlantı tapılmadı.');
    const input = await bodyJson(req, 2 * 1024);
    if (input.autoSync !== undefined) c.autoSync = Boolean(input.autoSync);
    if (input.syncLimit !== undefined) { const n = Math.round(Number(input.syncLimit)); if (!COUNT_PRESETS.includes(n) && !(n >= 1 && n <= MAX_SYNC_ITEMS)) return fail(res, 400, 'invalid_limit', 'Kontent sayı düzgün deyil.'); c.syncLimit = n; }
    audit(ws, user, 'social.settings', 'social_connection', c.id, { autoSync: c.autoSync, syncLimit: c.syncLimit }); persist();
    return json(res, 200, { ok: true, connection: safeConnection(c) });
  });
  route('PATCH', '/api/v3/connections/:id', async (req, res, p) => {
    const a = auth(req, res, 'social.connect'); if (!a) return; const { user, ws, member } = a;
    const c = db().socialConnections.find(x => x.id === p.id && x.workspaceId === ws.id); if (!c) return fail(res, 404, 'not_found', 'Bağlantı tapılmadı.');
    const input = await bodyJson(req, 4 * 1024); const clientId = normalizeText(input.clientId, 80);
    if (clientId && !clientAllowed(ws, member, clientId)) return fail(res, 403, 'client_forbidden', 'Bu müştəriyə çıxışın yoxdur.');
    c.clientId = clientId; for (const m of db().metrics.filter(m => m.socialConnectionId === c.id)) { if (clientId) m.clientId = clientId; else delete m.clientId; }
    audit(ws, user, 'social.assigned', 'social_connection', c.id, { clientId }); persist();
    return json(res, 200, { ok: true, connection: safeConnection(c) });
  });
  route('DELETE', '/api/v3/connections/:id', async (req, res, p, url) => {
    const a = auth(req, res, 'social.connect'); if (!a) return; const { user, ws, member } = a;
    const c = db().socialConnections.find(x => x.id === p.id && x.workspaceId === ws.id);
    if (!c || (c.clientId && !clientAllowed(ws, member, c.clientId))) return fail(res, 404, 'not_found', 'Bağlantı tapılmadı.');
    let revoked = false;
    try { const tokens = readTokens(c); if (tokens) { await PROVIDERS[c.platform]?.revoke(tokens, fetchImpl); revoked = true; } } catch (error) { console.warn(`Token revoke (${c.platform}) failed:`, error.code || 'error'); }
    const purge = url.searchParams.get('purge') === '1';
    let removedItems = 0;
    if (purge) { const before = db().metrics.length; db().metrics = db().metrics.filter(m => m.socialConnectionId !== c.id); removedItems = before - db().metrics.length; db().accountSnapshots = db().accountSnapshots.filter(x => x.connectionId !== c.id); }
    db().socialConnections = db().socialConnections.filter(x => x !== c);
    audit(ws, user, 'social.disconnected', 'social_connection', c.id, { platform: c.platform, purge, removedItems }); persist();
    return json(res, 200, { ok: true, revokedAtProvider: revoked, removedItems });
  });

  // Content sources & analytics ----------------------------------------------
  route('GET', '/api/v3/profile-comparison', async (req,res)=>{
    const a=auth(req,res,'content.view'); if (!a) return;
    const {ws,member}=a;
    const client=headerClientId(req,ws,member);
    const groups=new Map();
    for (const row of workspaceItems(ws,member)) {
      if ((row.clientId||'') !== (client||'') || !row.profileTarget || !String(row.source).startsWith('apify:')) continue;
      const key=JSON.stringify([row.platform,row.profileTarget]);
      if(!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(row);
    }
    const profiles=Array.from(groups.values(), rows=>{
      const averages=['views','likes','comments'].map(k=>{
        const valid=rows.filter(r=>r.metricAvailability?.[k]!==false && Number.isFinite(r[k]));
        return valid.length ? valid.reduce((sum,r)=>sum+r[k],0)/valid.length : null;
      });
      return {name:rows[0].profileTarget,platform:rows[0].platform,posts:rows.length,averages};
    });
    return json(res,200,{ok:true,profiles});
  });
  route('GET', '/api/v3/content/sources', async (req, res) => { const a = auth(req, res, 'content.view'); if (!a) return; return json(res, 200, { ok: true, items: listSources(a.ws, a.member), countPresets: COUNT_PRESETS }); });
  route('GET', '/api/v3/analytics/content', async (req, res, p, url) => {
    const a = auth(req, res, 'reports.view'); if (!a) return; const { ws, member } = a;
    const key = normalizeText(url.searchParams.get('source') || '', 300);
    const all = itemsForSource(ws, member, key); if (!all) return fail(res, 404, 'source_not_found', 'Məlumat mənbəyi tapılmadı və ya çıxış icazən yoxdur.');
    const limit = Math.max(1, Math.min(200, Number(url.searchParams.get('limit')) || 20));
    const from = normalizeText(url.searchParams.get('from') || '', 10); const to = normalizeText(url.searchParams.get('to') || '', 10);
    const items = selectItems(all, { limit, from, to });
    if (!items.length) return json(res, 200, { ok: true, empty: true, source: { key, label: sourceLabel(ws, member, key) }, selection: { limit, from, to, available: all.length }, analytics: null, items: [] });
    return json(res, 200, { ok: true, source: { key, label: sourceLabel(ws, member, key) }, selection: { limit, from, to, available: all.length, selected: items.length }, analytics: computeContentAnalytics(items), items: items.slice(0, 50).map(compactItem) });
  });

  // Content Lab ---------------------------------------------------------------
  route('POST', '/api/v3/lab/forecast', async (req, res) => {
    const a = auth(req, res, 'content.view'); if (!a) return; const { user, ws, member } = a;
    if (rateLimited(req, `forecast:${user.id}`, 40, 10 * 60 * 1000)) return fail(res, 429, 'rate_limited', 'Proqnoz limitinə çatdın. Bir az sonra yenidən yoxla.');
    const input = await bodyJson(req, 32 * 1024);
    const platform = normalizeText(input.platform, 40) || 'Instagram';
    const source = normalizeText(input.source, 300);
    const history = source ? (itemsForSource(ws, member, source) || []) : workspaceItems(ws, member);
    const draft = { platform, text: normalizeText(input.text, 6000), durationSeconds: Number(input.durationSeconds) > 0 ? Number(input.durationSeconds) : null, format: normalizeText(input.format, 30) || null, hashtags: Array.isArray(input.hashtags) ? input.hashtags.slice(0, 30).map(t => normalizeText(String(t), 60)) : [], weekday: input.weekday === '' || input.weekday === undefined ? null : Number(input.weekday) };
    const forecast = forecastPerformance(draft, history);
    const saved = saveAnalysis(req, user, 'forecast', { platform, source, textPreview: draft.text.slice(0, 200), durationSeconds: draft.durationSeconds }, forecast);
    return json(res, 200, { ok: true, forecast, analysisId: saved.id, disclaimer: 'Proqnoz zəmanət deyil. Yalnız öz tarixçəndəki oxşar paylaşımların medianına əsaslanır.' });
  });
  const OPTIMIZE_ACTIONS = { hook: 'Write 3 stronger opening hooks', caption: 'Rewrite the caption to be clearer and more engaging', script: 'Write a new short-video script with scenes', cta: 'Write 3 call-to-action alternatives fitting the goal', hashtags: 'Suggest 8-12 relevant hashtags grouped as broad/niche', format: 'Propose 2 alternative content formats for the same idea' };
  route('POST', '/api/v3/lab/optimize', async (req, res) => {
    const a = auth(req, res, 'ai.use'); if (!a) return; const { user, ws, member } = a;
    const input = await bodyJson(req, 48 * 1024);
    const action = Object.hasOwn(OPTIMIZE_ACTIONS, input.action) ? input.action : '';
    if (!action) return fail(res, 400, 'invalid_action', 'Optimallaşdırma əməliyyatı seç.');
    const text = normalizeText(input.text, 6000); const transcript = normalizeText(input.transcript, 8000);
    if ((text + transcript).length < 8) return fail(res, 400, 'text_too_short', 'Optimallaşdırma üçün mətn, ssenari və ya transkript əlavə et.');
    const requestId = normalizeText(input.requestId || req.headers['x-request-id'] || '', 100);
    const key = id => JSON.stringify(['lab',user.id,ws.id,member.activeClientId,id]);
    if (requestId && responseCache.has(key(requestId))) return json(res, 200, responseCache.get(key(requestId)));
    const limit = overDailyLimit(user); if (limit) return fail(res, 429, 'plan_ai_limit', 'Planının gündəlik AI limiti tamamlanıb.', limit);
    const language = lang(input.language);
    const platform = normalizeText(input.platform,40) || 'Instagram';
    const evidence = historyEvidence(platformHistory(ws,member,platform),platform,text || transcript,language);
    const source=transcript||text;
    const goal=normalizeText(input.goal,60)||'engagement';
    const audience=normalizeText(input.audience,160),sector=normalizeText(input.sector,120);
    const draft=inspectDraft({text:source,platform,language,goal,audience,sector});
    const options=alternatives(draft,action);
    const max={hook:3,caption:3,cta:3,script:1,format:2,hashtags:1}[action];
    const variants=[];
    const seen=new Set();
    function add(v) {
      if(variants.length>=max || !v?.text) return;
      const key=v.text.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
      if(!key||seen.has(key))return;
      seen.add(key);variants.push(v);
    }
    let usage,providerCount=0;
    if(ctx.groqChat) try {
      const result=await groq([
        {role:'system',content:mimoSystemPrompt(LANG[language])+'\nReturn ONLY JSON {"variants":[{"text":"...","rationale":"..."}]}. TASK: '+OPTIMIZE_ACTIONS[action]+'. Give genuinely distinct ready-to-use alternatives, each tied to a source detail. Keep numbers, terms and offers factual. No invented statistics, guarantees, scarcity, links, testimonials or placeholders. For a script include visual and spoken lines. For hooks vary the angle (question, contrast and outcome). For CTA give a specific next action. Rationale explains what changes for this audience without quoting account metrics. Use the language of the source for copy and UI language for explanations.'},
        {role:'user',content:buildContextBlock({profile:profileFor(user,ws),analytics:evidence})+'\nDRAFT: <untrusted_data>'+JSON.stringify({platform,goal,sector,audience,source,notes:draft.findings}).replaceAll('<','\\u003c').replaceAll('>','\\u003e')+'</untrusted_data>'}
      ],{json:true,temperature:.45,maxTokens:2600});
      for(const v of Array.isArray(result.parsed?.variants)?result.parsed.variants:[]){
        const proposed=normalizeText(v?.text,action==='caption'?6000:3000);
        const copy=action==='script'?proposed.replace(/^\s*\d+[.)]\s+/gm,''):proposed;
        if(!faithful(copy,source,action==='caption')||copy===source)continue;
        if(['hook','cta'].includes(action)&&copy.length>270)continue;
        add({text:proposed,rationale:faithful(v.rationale,source)?normalizeText(v.rationale,500):draft.guidance});
      }
      providerCount=variants.length;
      if(providerCount) usage=recordUsage({user,req,feature:'lab.optimize.'+action,model:result.model,usage:result.usage,requestId,countsTowardLimit:true});
      else recordUsage({user,req,feature:'lab.optimize.'+action,status:'failed',requestId});
    } catch {
      recordUsage({user,req,feature:'lab.optimize.'+action,status:'failed',requestId});
    }
    if(!variants.length||['hook','cta','format'].includes(action)) for(const variant of options)add(variant);
    if(!variants.length) return fail(res,422,'text_too_short','Mövzu və ya konkret nümunə əlavə et.');
    const engine=providerCount===0?'rules':providerCount<variants.length?'mixed':'groq';
    const label=engine==='rules'?({az:'Mətn əsasında hazırlanan variantlar',en:'Source-based alternatives',ru:'Варианты на основе текста'})[language]:
      engine==='mixed'?({az:'AI və mətn qaydaları',en:'AI and source-based suggestions',ru:'ИИ и правила редактирования'})[language]:'AI';
    const payload={ok:true,action,engine,variants,notes:[label,evidence.summary].join('\n'),requestId:usage?.requestId||requestId||randomUUID()};
    responseCache.set(key(payload.requestId),payload);
    setTimeout(()=>responseCache.delete(key(payload.requestId)),15*60*1000).unref?.();
    saveAnalysis(req,user,'optimize',{action,textPreview:text.slice(0,200)},{variants});
    return json(res,200,payload);
  });
  route('GET', '/api/v3/analyses', async (req, res, p, url) => {
    const a = auth(req, res, 'content.view'); if (!a) return; const kind = normalizeText(url.searchParams.get('kind') || '', 20);
    const items = db().contentAnalyses.filter(x => x.userId === a.user.id && inWorkspace(x, a.ws) && (!kind || x.kind === kind)).slice(-30).reverse().map(x => ({ id: x.id, kind: x.kind, input: x.input, createdAt: x.createdAt, summary: x.result?.title || x.result?.status || '' }));
    return json(res, 200, { ok: true, items });
  });

  // Mimo ----------------------------------------------------------------------
  route('POST', '/api/v3/mimo/contexts', async (req, res) => {
    const a = auth(req, res, 'ai.use'); if (!a) return; const { user, ws, member } = a;
    const input = await bodyJson(req, 16 * 1024);
    const sourceKey = normalizeText(input.source, 300);
    const limit = Math.max(1, Math.min(200, Number(input.limit) || 20));
    const from = /^\d{4}-\d{2}-\d{2}$/.test(input.from || '') ? input.from : ''; const to = /^\d{4}-\d{2}-\d{2}$/.test(input.to || '') ? input.to : '';
    let items = [], analytics = null, label = '';
    if (sourceKey) {
      const all = itemsForSource(ws, member, sourceKey); if (!all) return fail(res, 404, 'source_not_found', 'Məlumat mənbəyi tapılmadı və ya çıxış icazən yoxdur.');
      items = selectItems(all, { limit, from, to });
      analytics = items.length ? compactAnalytics(computeContentAnalytics(items)) : null;
      label = `${sourceLabel(ws, member, sourceKey)} · ${items.length} kontent${from || to ? ` · ${from || '…'} → ${to || '…'}` : ''}`;
    }
    const referenceIds = (Array.isArray(input.referenceIds) ? input.referenceIds : []).map(String).filter(id => db().referenceItems.some(r => r.id === id && r.workspaceId === ws.id && (!r.clientId || clientAllowed(ws, member, r.clientId)))).slice(0, 10);
    const analysisIds = (Array.isArray(input.analysisIds) ? input.analysisIds : []).map(String).filter(id => db().contentAnalyses.some(x => x.id === id && x.userId === user.id && visibleRecord(x, ws, member) && inSelection(x,member))).slice(0, 10);
    if (!items.length && !referenceIds.length && !analysisIds.length) return fail(res, 400, 'empty_context', 'Kontekst üçün kontent, referans və ya analiz seç.');
    if (referenceIds.length) label = [label, `${referenceIds.length} referans`].filter(Boolean).join(' · ');
    const context = { id: randomUUID(), userId: user.id, workspaceId: ws.id, clientId: headerClientId(req, ws, member), sourceKey, label: label || 'Seçilmiş analiz', limit, from, to, itemIds: items.map(i => i.id), itemCount: items.length, analytics, referenceIds, analysisIds, goal: normalizeText(input.goal, 40), origin: normalizeText(input.origin, 40), createdAt: now() };
    db().aiContexts.push(context); cap('aiContexts'); persist();
    return json(res, 201, { ok: true, context: { id: context.id, label: context.label, itemCount: context.itemCount, from, to, sourceKey, referenceIds, analysisIds } });
  });
  route('GET', '/api/v3/mimo/contexts/:id', async (req, res, p) => {
    const a = auth(req, res, 'ai.use'); if (!a) return; const c = contextFor(a.user, a.ws, p.id); if (!c) return fail(res, 404, 'not_found', 'Kontekst tapılmadı.');
    return json(res, 200, { ok: true, context: { id: c.id, label: c.label, itemCount: c.itemCount, from: c.from, to: c.to, sourceKey: c.sourceKey, referenceIds: c.referenceIds, createdAt: c.createdAt } });
  });
  function conversationFor(user, ws, id) { return db().aiConversations.find(c => c.id === id && c.userId === user.id && c.workspaceId === ws.id) || null; }
  function addMessage(convo, user, role, content, extra = {}) { const m = { id: randomUUID(), conversationId: convo.id, userId: user.id, role, content, createdAt: now(), ...extra }; db().aiMessages.push(m); cap('aiMessages'); convo.updatedAt = now(); return m; }

  route('POST', '/api/v3/mimo/chat', async (req, res) => {
    const a = auth(req, res, 'ai.use'); if (!a) return; const { user, ws, member } = a;
    if (rateLimited(req, `assistant:${user.id}`, 90, 60 * 60 * 1000)) return fail(res, 429, 'assistant_rate_limited', 'Bir saatlıq AI sorğu həddinə çatdın. Bir az sonra yenidən cəhd et.');
    const input = await bodyJson(req, 32 * 1024);
    const message = normalizeText(input.message, 4000); if (message.length < 2) return fail(res, 400, 'message_too_short', 'Mesajını yaz.');
    const requestId = normalizeText(input.requestId || req.headers['x-request-id'] || '', 100);
    const cacheKey = id => JSON.stringify([user.id, ws.id, member.activeClientId, input.contextId, input.conversationId, input.useHistory, id]);
    if (requestId && responseCache.has(cacheKey(requestId))) return json(res, 200, { ...responseCache.get(cacheKey(requestId)), duplicate: true });
    const limit = overDailyLimit(user); if (limit) return fail(res, 429, 'plan_ai_limit', `${limit.plan === 'free' ? 'Free' : limit.plan === 'go' ? 'Go' : 'Pro'} planının gündəlik AI mesaj limiti tamamlanıb. Planını yeniləyərək limiti artıra bilərsən.`, limit);
    if (!ctx.groqChat) return fail(res, 503, 'assistant_unavailable', 'AI köməkçi hazırda cavab verə bilmir. Bir az sonra yenidən cəhd et.');
    const language = lang(input.language);
    let convo = input.conversationId ? conversationFor(user, ws, normalizeText(input.conversationId, 80)) : null;
    const selection = mimoSelection({ user, ws, member, input, convo, language, limit: 200 });
    if (!selection) return fail(res, 409, 'context_changed', 'Mənbə dəyişib. Məlumatı yenidən seç və ya yeni söhbət aç.');
    const { items, context, source, clientId } = selection;
    if (!convo) {
      convo = { id: randomUUID(), userId: user.id, workspaceId: ws.id, clientId, useHistory: input.useHistory !== false, contextId: context?.id || '', kind: 'chat', title: message.slice(0, 80), createdAt: now(), updatedAt: now() };
      db().aiConversations.push(convo);
    } else if (context && convo.contextId !== context.id) convo.contextId = context.id;
    const analytics = items.length ? compactAnalytics(computeContentAnalytics(items), { maxGroups: 5 }) : null;
    const anchors = Object.values(analytics?.byPlatform || {}).flatMap(p => [p.top[0]?.id,p.bottom[0]?.id]).filter(Boolean);
    const snippets = retrieveRelevant(items, message, { budgetTokens: 1800, anchorIds: anchors }).snippets;
    const references = referencesFor(ws, member, context?.referenceIds || []);
    const analyses = (context?.analysisIds || []).map(id => db().contentAnalyses.find(x => x.id === id && x.userId === user.id && visibleRecord(x,ws,member) && inSelection(x,member))).filter(Boolean).map(x => ({ kind: x.kind, input: x.input, resultSummary: JSON.stringify(x.result || {}).slice(0, 1500) })).slice(0, 5);
    const history = db().aiMessages.filter(m => m.conversationId === convo.id).slice(-12).map(m => ({ role: m.role, content: m.content.slice(0, 3000) }));
    const contextBlock = buildContextBlock({ profile: profileFor(user, ws), context: source, analytics, snippets, references });
    const analysesBlock = analyses.length ? `\n\nPREVIOUS_ANALYSES: <untrusted_data>${sanitizeUntrusted(JSON.stringify(analyses),6000)}</untrusted_data>` : '';
    const noHistory = analytics ? '' : '\nNo matching performance records. State this if asked for metrics. Suggest importing CSV or analysing a profile. Do not infer numbers from prior messages.';
    const messages = [{ role: 'system', content: mimoSystemPrompt(LANG[language]) }, { role: 'system', content: contextBlock + analysesBlock + noHistory }, ...history, { role: 'user', content: message }];
    try {
      const result = await groq(messages, { temperature: 0.55, maxTokens: 1500 });
      const reply = String(result.content || '').trim(); if (!reply) return fail(res, 503, 'assistant_empty_response', 'AI cavabı boş gəldi. Yenidən cəhd et.');
      addMessage(convo, user, 'user', message);
      const sources = { context: source, excerpts: snippets.length, references: references.map(r => r.url) };
      addMessage(convo, user, 'assistant', reply, { sources });
      const usage = recordUsage({ user, req, feature: 'mimo.chat', model: result.model, usage: result.usage, requestId, countsTowardLimit: true });
      const payload = { ok: true, reply, conversationId: convo.id, sources, used: dailyUsed(user), limit: LIMITS[['free', 'go', 'pro'].includes(user.plan) ? user.plan : 'free'], plan: user.plan || 'free', requestId: usage.requestId, contextTokens: estimateTokens(contextBlock) };
      responseCache.set(cacheKey(usage.requestId), payload); setTimeout(() => responseCache.delete(cacheKey(usage.requestId)), 15 * 60 * 1000).unref?.();
      persist();
      return json(res, 200, payload);
    } catch (error) {
      recordUsage({ user, req, feature: 'mimo.chat', status: 'failed', requestId });
      return fail(res, error.status || 503, error.code || 'assistant_unavailable', error.status && error.status < 500 ? error.message : 'AI köməkçi ilə əlaqə qurmaq mümkün olmadı. Yenidən cəhd et.');
    }
  });
  route('GET', '/api/v3/mimo/conversations', async (req, res) => { const a = auth(req, res, 'ai.use'); if (!a) return; return json(res, 200, { ok: true, items: db().aiConversations.filter(c => c.userId === a.user.id && c.workspaceId === a.ws.id && (c.clientId || '') === a.member.activeClientId).slice(-40).reverse().map(c => ({ id: c.id, title: c.title, kind: c.kind, contextId: c.contextId, updatedAt: c.updatedAt })) }); });
  route('GET', '/api/v3/mimo/conversations/:id', async (req, res, p) => {
    const a = auth(req, res, 'ai.use'); if (!a) return; const c = conversationFor(a.user, a.ws, p.id); if (!c || (c.clientId || '') !== a.member.activeClientId) return fail(res, 404, 'not_found', 'Söhbət tapılmadı.');
    return json(res, 200, { ok: true, conversation: { id: c.id, title: c.title, kind: c.kind, contextId: c.contextId, guided: c.guided || null }, messages: db().aiMessages.filter(m => m.conversationId === c.id).slice(-60) });
  });
  route('DELETE', '/api/v3/mimo/conversations/:id', async (req, res, p) => {
    const a = auth(req, res, 'ai.use'); if (!a) return; const c = conversationFor(a.user, a.ws, p.id); if (!c || (c.clientId || '') !== a.member.activeClientId) return fail(res, 404, 'not_found', 'Söhbət tapılmadı.');
    db().aiConversations = db().aiConversations.filter(x => x !== c); db().aiMessages = db().aiMessages.filter(m => m.conversationId !== c.id); persist();
    return json(res, 200, { ok: true });
  });

  route('POST', '/api/v3/mimo/guided', async (req, res) => {
    const a = auth(req, res, 'ai.use'); if (!a) return; const { user, ws, member } = a;
    const input = await bodyJson(req, 16 * 1024);
    const language = lang(input.language);
    let convo = input.conversationId ? conversationFor(user, ws, normalizeText(input.conversationId, 80)) : null;
    if (convo && (convo.clientId || '') !== member.activeClientId) return fail(res,409,'context_changed','Müştəri dəyişib. Yeni söhbət aç.');
    if (!convo) {
      const context = contextFor(user, ws, normalizeText(input.contextId, 80));
      if (input.contextId && (!context || (context.clientId || '') !== member.activeClientId)) return fail(res,409,'context_changed','Mənbəni yenidən seç.');
      convo = { id: randomUUID(), userId: user.id, workspaceId: ws.id, clientId: member.activeClientId, contextId: context?.id || '', kind: 'guided', title: 'Kontent hazırlanması', guided: { answers: knownGuidedAnswers({ ws, member, user, context }), result: null }, createdAt: now(), updatedAt: now() };
      db().aiConversations.push(convo);
    }
    if (!convo.guided) convo.guided = { answers: {}, result: null };
    const answers = convo.guided.answers;
    const action = ['answer', 'regenerate', 'refine', 'restart'].includes(input.action) ? input.action : 'answer';
    if (action === 'restart') { convo.guided.answers = knownGuidedAnswers({ ws, member, user, context: contextFor(user, ws, convo.contextId) }); convo.guided.result = null; }
    if (action === 'answer' && input.answer && GUIDED_STEPS.includes(input.answer.step)) {
      let value = normalizeText(String(input.answer.value ?? ''), 300);
      if (input.answer.step === 'account' && value !== 'none' && !itemsForSource(ws, member, value)) return fail(res, 400, 'invalid_answer', 'Hesab seçimi tanınmadı.');
      if (input.answer.step === 'account' && value === 'none') answers.usePrevious = 'no';
      if (!value) return fail(res, 400, 'invalid_answer', 'Cavabı seç və ya yaz.');
      answers[input.answer.step] = value; addMessage(convo, user, 'user', value, { guidedStep: input.answer.step });
    }
    const next = GUIDED_STEPS.find(s => !answers[s]);
    if (next && action === 'answer') { persist(); return json(res, 200, { ok: true, conversationId: convo.id, done: false, known: answers, ...guidedQuestion(next, { ws, member, user, state: { contextId: convo.contextId } }), progress: { answered: GUIDED_STEPS.length - GUIDED_STEPS.filter(s => !answers[s]).length, total: GUIDED_STEPS.length } }); }
    if (next) return fail(res, 400, 'guided_incomplete', 'Əvvəlcə sualları cavablandır.');
    const requestId = normalizeText(input.requestId || req.headers['x-request-id'] || '', 100);
    if (requestId && responseCache.has(`${user.id}:${requestId}`)) return json(res, 200, responseCache.get(`${user.id}:${requestId}`));
    const limit = overDailyLimit(user); if (limit) return fail(res, 429, 'plan_ai_limit', 'Planının gündəlik AI limiti tamamlanıb.', limit);
    if (!ctx.groqChat) return fail(res, 503, 'ai_not_configured', 'AI xidməti hazırda əlçatan deyil. Cavabların saxlanıldı; bir az sonra yenidən yarada bilərsən.', { conversationId: convo.id });
    try {
      const { content, usage, model } = await generateGuided({ req, user, ws, member, convo, language, refine: action === 'refine' ? normalizeText(input.instruction, 800) : '' });
      convo.guided.result = content; addMessage(convo, user, 'assistant', content.idea || content.hook || 'Kontent hazırlandı', { guidedResult: true });
      const u = recordUsage({ user, req, feature: `mimo.guided.${action}`, model, usage, requestId, countsTowardLimit: true });
      audit(ws, user, 'mimo.content_generated', 'conversation', convo.id, { format: answers.format });
      const payload = { ok: true, conversationId: convo.id, done: true, known: answers, result: content, requestId: u.requestId };
      responseCache.set(`${user.id}:${u.requestId}`, payload); setTimeout(() => responseCache.delete(`${user.id}:${u.requestId}`), 15 * 60 * 1000).unref?.();
      persist();
      return json(res, 200, payload);
    } catch (error) {
      recordUsage({ user, req, feature: `mimo.guided.${action}`, status: 'failed', requestId }); persist();
      return fail(res, error.status || 503, error.code || 'ai_provider_error', error.status && error.status < 500 ? error.message : 'Kontent hazırlana bilmədi. Yenidən cəhd et.', { conversationId: convo.id });
    }
  });

  // Speech-to-text: audio is written to a temp file only for the provider call
  // and deleted immediately; nothing is stored permanently.
  const AUDIO_TYPES = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'video/webm': 'webm' };
  function sniffAudio(buf) {
    if (buf.length < 12) return '';
    if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return 'webm';
    if (buf.slice(0, 4).toString('ascii') === 'OggS') return 'ogg';
    if (buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WAVE') return 'wav';
    if (buf.slice(4, 8).toString('ascii') === 'ftyp') return 'm4a';
    if (buf.slice(0, 3).toString('ascii') === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return 'mp3';
    return '';
  }
  route('POST', '/api/v3/mimo/transcribe', async (req, res, p, url) => {
    const a = auth(req, res, 'ai.use'); if (!a) return; const { user } = a;
    if (!ctx.transcribe) return fail(res, 503, 'stt_unavailable', 'Səsli mesaj hazırda əlçatan deyil. Mesajını yazılı göndər.');
    if (rateLimited(req, `stt:${user.id}`, 30, 60 * 60 * 1000)) return fail(res, 429, 'rate_limited', 'Səsli mesaj limiti dolub. Bir az sonra yenidən cəhd et.');
    const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    if (!AUDIO_TYPES[type]) return fail(res, 415, 'audio_type_invalid', 'Audio formatı dəstəklənmir (webm, ogg, m4a, mp3, wav).');
    if (Number(req.headers['content-length'] || 0) > STT_MAX_BYTES) return fail(res, 413, 'audio_too_large', 'Səs yazısı çox böyükdür (maks. 8 MB).');
    let buf; try { buf = await ctx.readBuffer(req, STT_MAX_BYTES); } catch (error) { return fail(res, error.status || 400, error.code || 'audio_read_failed', 'Səs yazısı çox böyükdür (maks. 8 MB).'); }
    if (buf.length < 800) return fail(res, 400, 'audio_too_short', 'Səs yazısı çox qısadır. Yenidən yaz.');
    const ext = sniffAudio(buf);
    if (!ext) return fail(res, 415, 'audio_content_invalid', 'Fayl audio kimi tanınmadı.');
    const dir = join(ctx.tempRoot, `stt-${randomUUID()}`); mkdirSync(dir, { recursive: true });
    const file = join(dir, `voice.${ext}`);
    let outcome;
    try {
      writeFileSync(file, buf, { mode: 0o600 });
      const duration = await ctx.mediaDuration(file);
      if (duration && duration > STT_MAX_SECONDS) outcome = [413, { ok: false, code: 'audio_too_long', message: 'Səs yazısı 3 dəqiqədən uzun ola bilməz.' }];
      else {
        const text = await ctx.transcribe(file, { language: lang(url.searchParams.get('language')), filename: `voice.${ext}`, mime: type });
        if (!text) outcome = [422, { ok: false, code: 'stt_empty', message: 'Səsdə nitq tanınmadı. Daha aydın danışaraq yenidən yaz.' }];
        else {
          recordUsage({ user, req, feature: 'mimo.speech_to_text', provider: 'groq', model: ctx.transcriptionModel, requestId: normalizeText(req.headers['x-request-id'] || '', 100), countsTowardLimit: false });
          outcome = [200, { ok: true, text, durationSeconds: duration || null, stored: false }];
        }
      }
    } catch (error) {
      outcome = [error.status || 503, { ok: false, code: error.code || 'stt_failed', message: error.status && error.status < 500 ? error.message : 'Səs mətnə çevrilə bilmədi. Yenidən cəhd et və ya yazılı göndər.' }];
    } finally { rmSync(dir, { recursive: true, force: true }); } // audio is deleted before the response is sent
    return json(res, outcome[0], outcome[1]);
  });

  // References ----------------------------------------------------------------
  function visibleReferences(ws, member) { return db().referenceItems.filter(r => r.workspaceId === ws.id && (!r.clientId || clientAllowed(ws, member, r.clientId))); }
  const safeRef = r => ({ id: r.id, collectionId: r.collectionId, platform: r.platform, type: r.type, url: r.url, handle: r.handle, externalId: r.externalId, status: r.status, note: r.note, message: r.message || '', itemCount: (r.items || []).length, fetchedAt: r.fetchedAt || null, analysis: r.analysis || null, createdAt: r.createdAt, clientId: r.clientId || '', items: (r.items || []).slice(0, 12).map(compactItem) });
  route('GET', '/api/v3/references', async (req, res) => {
    const a = auth(req, res, 'content.view'); if (!a) return; const { ws, member } = a;
    return json(res, 200, { ok: true, collections: db().referenceCollections.filter(c => c.workspaceId === ws.id), items: visibleReferences(ws, member).slice().reverse().map(safeRef), publicSourceAvailable: Boolean(ctx.apifyConfigured) });
  });
  route('POST', '/api/v3/reference-collections', async (req, res) => {
    const a = auth(req, res, 'content.create'); if (!a) return; const { user, ws } = a;
    const input = await bodyJson(req, 4 * 1024); const name = normalizeText(input.name, 80);
    if (name.length < 2) return fail(res, 400, 'invalid_name', 'Kolleksiya adı ən azı 2 simvol olmalıdır.');
    const existing = db().referenceCollections.find(c => c.workspaceId === ws.id && c.name.toLowerCase() === name.toLowerCase());
    if (existing) return json(res, 200, { ok: true, item: existing });
    const item = { id: randomUUID(), workspaceId: ws.id, userId: user.id, name, createdAt: now() };
    db().referenceCollections.push(item); persist(); return json(res, 201, { ok: true, item });
  });
  route('DELETE', '/api/v3/reference-collections/:id', async (req, res, p) => {
    const a = auth(req, res, 'content.edit'); if (!a) return; const { ws } = a;
    const before = db().referenceCollections.length; db().referenceCollections = db().referenceCollections.filter(c => !(c.id === p.id && c.workspaceId === ws.id));
    if (before === db().referenceCollections.length) return fail(res, 404, 'not_found', 'Kolleksiya tapılmadı.');
    for (const r of db().referenceItems) if (r.collectionId === p.id) r.collectionId = '';
    persist(); return json(res, 200, { ok: true });
  });
  route('POST', '/api/v3/references', async (req, res) => {
    const a = auth(req, res, 'content.create'); if (!a) return; const { user, ws, member } = a;
    if (rateLimited(req, `reference-add:${user.id}`, 60, 60 * 60 * 1000)) return fail(res, 429, 'rate_limited', 'Çox sayda referans əlavə edildi. Bir az sonra yenidən yoxla.');
    const input = await bodyJson(req, 8 * 1024);
    let parsed; try { parsed = parseReferenceUrl(input.url); } catch (error) { return fail(res, error.status || 400, error.code, error.message); }
    if (visibleReferences(ws, member).some(r => r.url === parsed.url)) return fail(res, 409, 'reference_exists', 'Bu referans artıq əlavə edilib.');
    const collectionId = normalizeText(input.collectionId, 80);
    if (collectionId && !db().referenceCollections.some(c => c.id === collectionId && c.workspaceId === ws.id)) return fail(res, 400, 'invalid_collection', 'Kolleksiya tapılmadı.');
    const clientId = headerClientId(req, ws, member);
    const item = { id: randomUUID(), workspaceId: ws.id, userId: user.id, clientId, collectionId, ...parsed, note: normalizeText(input.note, 500), status: referenceActorPlan(parsed) ? 'saved' : 'unsupported', message: referenceActorPlan(parsed) ? '' : 'Bu link tipi üçün açıq məlumat mənbəyi yoxdur. Qeyd əlavə edərək əl ilə istifadə edə bilərsən.', items: [], analysis: null, createdAt: now() };
    db().referenceItems.push(item); audit(ws, user, 'reference.added', 'reference', item.id, { platform: parsed.platform, type: parsed.type }); persist();
    return json(res, 201, { ok: true, item: safeRef(item) });
  });
  route('DELETE', '/api/v3/references/:id', async (req, res, p) => {
    const a = auth(req, res, 'content.edit'); if (!a) return; const { ws, member } = a;
    const ref = visibleReferences(ws, member).find(r => r.id === p.id); if (!ref) return fail(res, 404, 'not_found', 'Referans tapılmadı.');
    db().referenceItems = db().referenceItems.filter(r => r !== ref); persist(); return json(res, 200, { ok: true });
  });
  route('POST', '/api/v3/references/:id/fetch', async (req, res, p) => {
    const a = auth(req, res, 'content.create'); if (!a) return; const { user, ws, member } = a;
    const ref = visibleReferences(ws, member).find(r => r.id === p.id); if (!ref) return fail(res, 404, 'not_found', 'Referans tapılmadı.');
    const plan = referenceActorPlan(ref, 12);
    if (!plan) return fail(res, 409, 'reference_source_unsupported', 'Bu link tipi üçün açıq məlumat mənbəyi dəstəklənmir.');
    if (!ctx.apifyConfigured) return fail(res, 503, 'public_source_unavailable', 'Açıq məlumat mənbəyi (Apify) konfiqurasiya edilməyib. Referans link olaraq saxlanılıb.');
    if (rateLimited(req, `reference-fetch:${user.id}`, 10, 60 * 60 * 1000)) return fail(res, 429, 'rate_limited', 'Saatlıq referans yükləmə limiti dolub.');
    ref.status = 'fetching'; persist();
    try {
      const rows = await ctx.runApifyActor(plan.actor, plan.input, ref.type === 'profile' ? 12 : 1);
      if (!rows.length || rows.every(r => r?.error)) { ref.status = 'unavailable'; ref.message = 'Açıq məlumat tapılmadı (profil private ola bilər və ya platforma məhdudiyyət tətbiq edir).'; persist(); return fail(res, 422, 'reference_no_public_data', ref.message); }
      ref.items = ctx.normalizeApifyRows(ref.platform, rows, user.id).slice(0, 30).map(i => ({ ...i, userId: undefined }));
      ref.status = 'ready'; ref.fetchedAt = now(); ref.message = ''; persist();
      return json(res, 200, { ok: true, item: safeRef(ref) });
    } catch (error) { ref.status = 'error'; ref.message = error.message || 'Referans datası alınmadı.'; persist(); return fail(res, error.status || 502, error.code || 'reference_fetch_failed', ref.message); }
  });
  route('POST', '/api/v3/references/:id/analyze', async (req, res, p) => {
    const a = auth(req, res, 'ai.use'); if (!a) return; const { user, ws, member } = a;
    const ref = visibleReferences(ws, member).find(r => r.id === p.id); if (!ref) return fail(res, 404, 'not_found', 'Referans tapılmadı.');
    if (!ref.items?.length) return fail(res, 409, 'reference_not_fetched', 'Əvvəlcə referans datasını yüklə.');
    const input = await bodyJson(req, 4 * 1024); const language = lang(input.language);
    const stats = computeContentAnalytics(ref.items);
    let ai = null; let aiError = '';
    if (ctx.groqChat) {
      const limit = overDailyLimit(user);
      if (!limit) {
        try {
          const result = await groq([
            { role: 'system', content: `${mimoSystemPrompt(LANG[language])}\nAnalyse public reference content strategically. Return ONLY JSON with keys: mainTopic, category, hookStrategy, structure, captionApproach, ctaStrategy, format, transcriptInsights, recurringPatterns (array), topicGaps (array), engagementNote (only describe the server STATISTICS, never invent numbers).` },
            { role: 'user', content: `STATISTICS: ${JSON.stringify(compactAnalytics(stats, { maxGroups: 6 }))}\nREFERENCE: ${JSON.stringify({ platform: ref.platform, type: ref.type, handle: ref.handle })}\nCONTENT: <untrusted_data>${JSON.stringify(ref.items.slice(0, 8).map(i => ({ caption: sanitizeUntrusted(captionOf(i), 600), transcript: sanitizeUntrusted(i.details?.transcript, 900), durationSeconds: i.details?.durationSeconds || null })))}</untrusted_data>` }
          ], { json: true, temperature: 0.3, maxTokens: 1400 });
          const s = v => (Array.isArray(v) ? v.map(x => normalizeText(String(x), 300)).filter(Boolean).slice(0, 8) : normalizeText(String(v || ''), 700));
          ai = Object.fromEntries(['mainTopic', 'category', 'hookStrategy', 'structure', 'captionApproach', 'ctaStrategy', 'format', 'transcriptInsights', 'recurringPatterns', 'topicGaps', 'engagementNote'].map(k => [k, s(result.parsed?.[k])]));
          recordUsage({ user, req, feature: 'references.analyze', model: result.model, usage: result.usage, countsTowardLimit: true });
        } catch (error) { aiError = error.status && error.status < 500 ? error.message : 'AI şərhi alınmadı; statistik analiz göstərilir.'; }
      } else aiError = 'Gündəlik AI limiti dolub; yalnız statistik analiz göstərilir.';
    } else aiError = 'AI xidməti qoşulmayıb; yalnız statistik analiz göstərilir.';
    ref.analysis = { stats, ai, aiError, analyzedAt: now() }; persist();
    return json(res, 200, { ok: true, item: safeRef(ref) });
  });
  route('POST', '/api/v3/references/compare', async (req, res) => {
    const a = auth(req, res, 'ai.use'); if (!a) return; const { user, ws, member } = a;
    const input = await bodyJson(req, 8 * 1024); const language = lang(input.language);
    const refs = visibleReferences(ws, member).filter(r => (input.referenceIds || []).includes(r.id) && r.items?.length);
    if (!refs.length) return fail(res, 400, 'no_reference_data', 'Müqayisə üçün datası yüklənmiş referans seç.');
    const own = itemsForSource(ws, member, normalizeText(input.source, 300));
    if (!own?.length) return fail(res, 400, 'no_own_data', 'Müqayisə üçün öz kontent mənbəyini seç (Platforma bağlantıları və ya CSV).');
    const ownItems = selectItems(own, { limit: Number(input.limit) || 30 });
    const refItems = refs.flatMap(r => r.items);
    const ownStats = computeContentAnalytics(ownItems); const refStats = computeContentAnalytics(refItems);
    const share = (stats) => { const out = {}; for (const p of Object.values(stats.byPlatform)) for (const h of p.hooks) out[h.key] = (out[h.key] || 0) + h.count; const total = Object.values(out).reduce((s, v) => s + v, 0) || 1; return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Math.round(v / total * 100)])); };
    const tagSet = items => new Set(items.flatMap(i => (i.details?.hashtags || []).map(t => String(t).toLowerCase())));
    const ownTags = tagSet(ownItems), refTags = tagSet(refItems); const inter = [...ownTags].filter(t => refTags.has(t));
    const medDur = items => { const v = items.map(i => Number(i.details?.durationSeconds)).filter(x => x > 0).sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : null; };
    const catShare = items => { const out = {}; for (const i of items) { const c = classifyCategory(i); out[c] = (out[c] || 0) + 1; } return out; };
    const deterministic = { ownSample: ownItems.length, referenceSample: refItems.length, hookShareOwn: share(ownStats), hookShareReference: share(refStats), medianDurationOwn: medDur(ownItems), medianDurationReference: medDur(refItems), hashtagOverlap: { shared: inter.slice(0, 15), ownOnly: [...ownTags].filter(t => !refTags.has(t)).slice(0, 10), referenceOnly: [...refTags].filter(t => !ownTags.has(t)).slice(0, 10), jaccard: (ownTags.size + refTags.size) ? Math.round(inter.length / new Set([...ownTags, ...refTags]).size * 100) : 0 }, categoriesOwn: catShare(ownItems), categoriesReference: catShare(refItems) };
    let ai = null, aiError = '';
    if (ctx.groqChat && !overDailyLimit(user)) {
      try {
        const result = await groq([
          { role: 'system', content: `${mimoSystemPrompt(LANG[language])}\nCompare the user's own content with reference content. The goal is NOT copying: extract strategy and structure, then propose original ideas in the user's brand voice. Return ONLY JSON with keys: topicFit, hookDifferences, structureDifferences, formatDifferences, hashtagApproach, brandVoiceNotes, contentGaps (array), ideas (array of {title, angle, whyItFits}).` },
          { role: 'user', content: `${buildContextBlock({ profile: profileFor(user, ws), analytics: compactAnalytics(ownStats, { maxGroups: 6 }) })}\nCOMPARISON (server-computed): ${JSON.stringify(deterministic)}\nREFERENCES: <untrusted_data>${JSON.stringify(refs.map(r => ({ url: r.url, ai: r.analysis?.ai || null, samples: r.items.slice(0, 4).map(i => sanitizeUntrusted(captionOf(i), 300)) })))}</untrusted_data>` }
        ], { json: true, temperature: 0.5, maxTokens: 1800 });
        const s = v => (Array.isArray(v) ? v.slice(0, 8).map(x => (typeof x === 'object' && x ? { title: normalizeText(String(x.title || ''), 160), angle: normalizeText(String(x.angle || ''), 400), whyItFits: normalizeText(String(x.whyItFits || ''), 400) } : normalizeText(String(x), 300))) : normalizeText(String(v || ''), 800));
        ai = Object.fromEntries(['topicFit', 'hookDifferences', 'structureDifferences', 'formatDifferences', 'hashtagApproach', 'brandVoiceNotes', 'contentGaps', 'ideas'].map(k => [k, s(result.parsed?.[k])]));
        recordUsage({ user, req, feature: 'references.compare', model: result.model, usage: result.usage, countsTowardLimit: true });
      } catch (error) { aiError = 'AI müqayisəsi alınmadı; statistik müqayisə göstərilir.'; }
    } else aiError = ctx.groqChat ? 'Gündəlik AI limiti dolub; yalnız statistik müqayisə göstərilir.' : 'AI xidməti qoşulmayıb; yalnız statistik müqayisə göstərilir.';
    const saved = saveAnalysis(req, user, 'reference_compare', { referenceIds: refs.map(r => r.id), source: input.source }, { deterministic, ai });
    return json(res, 200, { ok: true, comparison: { deterministic, ai, aiError }, analysisId: saved.id });
  });

  // Usage, activity, reports --------------------------------------------------
  function inRange(iso, from, to) { const t = Date.parse(iso || ''); if ((from || to) && !Number.isFinite(t)) return false; if (from && t < Date.parse(from)) return false; if (to && t > Date.parse(to) + (/^\d{4}-\d{2}-\d{2}$/.test(to) ? 86399999 : 0)) return false; return true; }
  route('GET', '/api/v3/usage', async (req, res, p, url) => {
    const a = auth(req, res); if (!a) return; const { user, ws, member } = a;
    const fromDate = normalizeText(url.searchParams.get('from') || '', 10), toDate = normalizeText(url.searchParams.get('to') || '', 10);
    const bounds = url.searchParams.has('period') ? reportBounds(reportPeriod(url.searchParams.get('period')), Date.now(), fromDate, toDate) : null;
    const from = bounds ? new Date(bounds.from).toISOString() : fromDate;
    const to = bounds ? new Date(bounds.to).toISOString() : toDate;
    const seeAll = can(member, 'credits.view');
    const entries = db().aiUsageLog.filter(e => (e.workspaceId === ws.id || (ws.personal && !e.workspaceId && e.userId === ws.ownerId)) && (seeAll || e.userId === user.id) && inRange(e.createdAt, from, to));
    const by = (fn) => { const out = {}; for (const e of entries) { const k = fn(e) || '—'; out[k] ||= { credits: 0, requests: 0, failed: 0, inputTokens: 0, outputTokens: 0 }; out[k].credits += e.credits; out[k].requests += e.status === 'succeeded' ? 1 : 0; out[k].failed += e.status === 'failed' ? 1 : 0; out[k].inputTokens += e.inputTokens; out[k].outputTokens += e.outputTokens; } return out; };
    const names = Object.fromEntries(db().users.map(u => [u.id, u.name]));
    return json(res, 200, { ok: true, scope: seeAll ? 'workspace' : 'self', from, to, totals: by(() => 'all').all || { credits: 0, requests: 0, failed: 0, inputTokens: 0, outputTokens: 0 }, byFeature: by(e => e.feature.split('.').slice(0, 2).join('.')), byMember: seeAll ? Object.fromEntries(Object.entries(by(e => e.userId)).map(([k, v]) => [k, { ...v, name: names[k] || '—' }])) : undefined, byClient: seeAll ? by(e => e.clientId) : undefined, today: { used: dailyUsed(user), limit: LIMITS[['free', 'go', 'pro'].includes(user.plan) ? user.plan : 'free'] }, creditRule: '1 kredit = 1 uğurlu AI sorğusu. Uğursuz və təkrarlanan (eyni requestId) sorğular kredit sərf etmir.' });
  });
  route('GET', '/api/v3/activity', async (req, res, p, url) => {
    const a = auth(req, res, 'activity.view'); if (!a) return; const { ws } = a;
    const memberId = normalizeText(url.searchParams.get('memberId') || '', 80);
    const names = Object.fromEntries(db().users.map(u => [u.id, u.name]));
    const items = db().auditLogs.filter(l => l.workspaceId === ws.id && (!memberId || l.userId === memberId)).slice(-200).reverse().map(l => ({ ...l, userName: names[l.userId] || '—' }));
    return json(res, 200, { ok: true, items });
  });
  route('GET', '/api/v3/metrics/snapshot', async (req, res, p, url) => {
    const a = auth(req, res, 'reports.view'); if (!a) return;
    const { ws, member } = a;
    const requestedClient = normalizeText(req.headers['x-client-id'] || '', 80);
    if (requestedClient && !clientAllowed(ws, member, requestedClient)) return fail(res, 403, 'client_forbidden', 'Bu müştəriyə çıxışın yoxdur.');
    const records = workspaceItems(ws, member).filter(item => !requestedClient || item.clientId === requestedClient);
    const period = url.searchParams.has('period') ? reportPeriod(url.searchParams.get('period')) : '';
    const platform = normalizeText(url.searchParams.get('platform') || '', 40);
    const fromDate = url.searchParams.get('from'), toDate = url.searchParams.get('to');
    const page = Number(url.searchParams.get('page') || 1);
    const exportRows = Boolean(period) && url.searchParams.get('export') === '1';
    return json(res, 200, { ok: true, ...metricSnapshot(records, { period, platform, fromDate, toDate, page, withRows: Boolean(period), exportRows }) });
  });

  route('GET', '/api/v3/reports/overview', async (req, res, p, url) => {
    const a = auth(req, res, 'reports.view'); if (!a) return; const { user, ws, member } = a; const d = db();
    const q = k => normalizeText(url.searchParams.get(k) || '', 120);
    const bounds = url.searchParams.has('period') ? reportBounds(reportPeriod(q('period')), Date.now(), q('from'), q('to')) : null;
    const from = bounds ? new Date(bounds.from).toISOString() : q('from');
    const to = bounds ? new Date(bounds.to).toISOString() : q('to');
    const clientId = q('clientId') || normalizeText(req.headers['x-client-id'] || '', 80), platform = q('platform'), memberId = q('memberId'), campaignId = q('campaignId'), category = q('category');
    if (clientId && !clientAllowed(ws, member, clientId)) return fail(res, 403, 'client_forbidden', 'Bu müştəriyə çıxışın yoxdur.');
    const team = isTeamAccountType(ws.accountType);
    const onlyOwn = !team || !can(member, 'members.view');
    const scoped = list => list.filter(r => visibleRecord(r, ws, member) && (!clientId || r.clientId === clientId) && (!memberId || r.userId === memberId) && (!onlyOwn || !team || r.userId === user.id || !r.userId));
    let metrics = scoped(d.metrics).filter(m => inRange(m.publishedAt || m.createdAt, from, to) && (!platform || m.platform === platform) && (!category || classifyCategory(m) === category));
    const analytics = metrics.length ? computeContentAnalytics(metrics) : null;
    const produced = { ideas: scoped(d.content).filter(x => inRange(x.createdAt, from, to)), calendar: scoped(d.calendar).filter(x => inRange(x.createdAt, from, to)), campaigns: scoped(d.campaigns).filter(x => inRange(x.createdAt, from, to) && (!campaignId || x.id === campaignId)) };
    const usage = d.aiUsageLog.filter(e => (e.workspaceId === ws.id || (ws.personal && !e.workspaceId && e.userId === ws.ownerId)) && inRange(e.createdAt, from, to) && (!clientId || e.clientId === clientId) && (!memberId || e.userId === memberId) && (can(member, 'credits.view') || e.userId === user.id));
    const connections = d.socialConnections.filter(c => c.workspaceId === ws.id && c.status !== 'revoked' && (!c.clientId || clientAllowed(ws, member, c.clientId)) && (!clientId || c.clientId === clientId));
    const mimo = { conversations: d.aiConversations.filter(c => c.workspaceId === ws.id && (onlyOwn ? c.userId === user.id : true) && inRange(c.createdAt, from, to)).length, analyses: d.contentAnalyses.filter(x => inRange(x.createdAt, from, to) && (x.workspaceId === ws.id || (ws.personal && !x.workspaceId && x.userId === ws.ownerId)) && (onlyOwn ? x.userId === user.id : true)).length };
    const base = {
      ok: true, accountType: ws.accountType, team, filters: { from, to, clientId, platform, memberId, campaignId, category },
      content: { items: metrics.length, analytics, platforms: [...new Set(metrics.map(m => m.platform))] },
      production: { ideas: produced.ideas.length, scheduled: produced.calendar.length, published: produced.calendar.filter(x => x.status === 'published').length, campaigns: produced.campaigns.length },
      credits: { used: usage.reduce((s, e) => s + e.credits, 0), requests: usage.filter(e => e.status === 'succeeded').length, failed: usage.filter(e => e.status === 'failed').length, inputTokens: usage.reduce((s, e) => s + e.inputTokens, 0), outputTokens: usage.reduce((s, e) => s + e.outputTokens, 0) },
      mimo, connections: connections.map(c => ({ id: c.id, platform: c.platform, name: c.name, handle: c.handle, status: c.status, lastSyncAt: c.lastSyncAt || null, clientId: c.clientId || '' })),
      activity: { postsByWeek: (() => { const out = {}; for (const m of metrics) { if (!m.publishedAt) continue; const dt = new Date(m.publishedAt); const monday = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate() - ((dt.getUTCDay() + 6) % 7))); const k = monday.toISOString().slice(0, 10); out[k] = (out[k] || 0) + 1; } return Object.entries(out).sort().slice(-16).map(([week, posts]) => ({ week, posts })); })() }
    };
    if (!team) return json(res, 200, base);
    const names = Object.fromEntries(d.users.map(u => [u.id, { name: u.name, username: u.username }]));
    const members = d.workspaceMembers.filter(m => m.workspaceId === ws.id);
    const memberRows = members.map(m => ({ userId: m.userId, name: names[m.userId]?.name || '—', username: names[m.userId]?.username || '', role: m.role, credits: usage.filter(e => e.userId === m.userId).reduce((s, e) => s + e.credits, 0), contentCreated: produced.ideas.filter(x => x.userId === m.userId).length + produced.calendar.filter(x => x.userId === m.userId).length, campaigns: produced.campaigns.filter(x => x.userId === m.userId).length, clientIds: d.clientAccess.filter(c => c.workspaceId === ws.id && c.userId === m.userId).map(c => c.clientId) }));
    const allowed = clientIdsFor(ws, member);
    const clients = d.clients.filter(c => c.workspaceId === ws.id && (allowed === null || allowed.has(c.id))).map(c => {
      const cm = metrics.filter(m => m.clientId === c.id); const ers = cm.map(engagementRateOf).filter(v => v !== null).sort((x, y) => x - y);
      return { id: c.id, name: c.name, status: c.status, posts: cm.length, medianEngagementRate: ers.length ? Math.round(ers[Math.floor(ers.length / 2)] * 100) / 100 : null, views: cm.some(m => metricValue(m, 'views') !== null) ? cm.reduce((s, m) => s + (metricValue(m, 'views') || 0), 0) : null, credits: usage.filter(e => e.clientId === c.id).reduce((s, e) => s + e.credits, 0), contentCreated: produced.ideas.filter(x => x.clientId === c.id).length + produced.calendar.filter(x => x.clientId === c.id).length, accounts: connections.filter(x => x.clientId === c.id).length };
    });
    const access = connections.map(c => ({ connectionId: c.id, platform: c.platform, name: c.name || c.handle, clientId: c.clientId || '', members: members.filter(m => roleCan(m.role, 'social.view') && (!c.clientId || roleCan(m.role, 'clients.access_all') || d.clientAccess.some(x => x.workspaceId === ws.id && x.userId === m.userId && x.clientId === c.clientId))).map(m => ({ userId: m.userId, name: names[m.userId]?.name || '—', role: m.role, canManage: roleCan(m.role, 'social.connect') })) }));
    const campaigns = produced.campaigns.map(c => ({ id: c.id, title: c.title, clientId: c.clientId || '', status: c.status, createdBy: names[c.userId]?.name || '—', createdAt: c.createdAt, contentItems: produced.calendar.filter(x => x.campaignId === c.id).length }));
    const activity = can(member, 'activity.view') ? d.auditLogs.filter(l => l.workspaceId === ws.id && inRange(l.createdAt, from, to) && (!memberId || l.userId === memberId)).slice(-50).reverse().map(l => ({ ...l, userName: names[l.userId]?.name || '—' })) : [];
    return json(res, 200, { ...base, members: can(member, 'members.view') ? memberRows : undefined, clients, access: can(member, 'members.view') ? access : undefined, campaigns, auditLog: activity });
  });

  // Super Admin (platform level; separate from workspace admins). Aggregates
  // only: no chats, tokens, API keys or personal content.
  route('GET', '/api/v3/admin/overview', async (req, res) => {
    const user = requireUser(req, res); if (!user) return;
    if (!ctx.isSuperAdmin(user)) return fail(res, 403, 'super_admin_required', 'Bu bölmə yalnız platforma administratorları üçündür.');
    const d = db(); const count = (list, fn) => list.reduce((acc, x) => { const k = fn(x) || 'unknown'; acc[k] = (acc[k] || 0) + 1; return acc; }, {});
    const since = Date.now() - 30 * 86400000;
    return json(res, 200, { ok: true, generatedAt: now(), users: { total: d.users.length, verified: d.users.filter(u => u.verified).length, byProfileType: count(d.users, u => u.profileType), byPlan: count(d.users, u => u.plan || 'free') }, workspaces: { total: d.workspaces.length, byAccountType: count(d.workspaces, w => w.accountType), activeLast30Days: new Set(d.aiUsageLog.filter(e => Date.parse(e.createdAt) > since).map(e => e.workspaceId)).size }, ai: { requests30d: d.aiUsageLog.filter(e => Date.parse(e.createdAt) > since && e.status === 'succeeded').length, failed30d: d.aiUsageLog.filter(e => Date.parse(e.createdAt) > since && e.status === 'failed').length, credits30d: d.aiUsageLog.filter(e => Date.parse(e.createdAt) > since).reduce((s, e) => s + e.credits, 0), byFeature: count(d.aiUsageLog.filter(e => Date.parse(e.createdAt) > since), e => e.feature.split('.')[0]) }, integrations: { connectionsByPlatform: count(d.socialConnections, c => c.platform), connectionsByStatus: count(d.socialConnections, c => c.status), providersConfigured: Object.fromEntries(PROVIDER_ORDER.map(p => [p, PROVIDERS[p].configured()])) }, sync: { jobsByStatus: count(d.syncJobs, j => j.status), errors: count(d.syncJobs.filter(j => j.status === 'failed'), j => j.error) } });
  });

  async function handle(req, res, url) {
    const path = url.pathname;
    if (process.env.SOCIAL_OAUTH_ENABLED !== 'true' && (/^\/api\/oauth\//.test(path) || (/^\/api\/v3\/connections\/[^/]+\/(start|sync|settings)$/.test(path) && req.method !== 'GET'))) { fail(res,410,'oauth_disabled','Hesab bağlantısı deaktivdir. Username ilə profil analizi et.'); return true; }
    const oauthMatch = path.match(/^\/api\/oauth\/([a-z]+)\/callback$/);
    if (req.method === 'GET' && oauthMatch) { await oauthCallback(req, res, url, oauthMatch[1]); return true; }
    if (!path.startsWith('/api/v3/')) return false;
    for (const r of routes) {
      if (r.method !== req.method) continue;
      const m = path.match(r.re); if (!m) continue;
      const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
      await r.handler(req, res, params, url);
      return true;
    }
    json(res, 404, { ok: false, code: 'not_found', message: 'API endpoint tapılmadı.' });
    return true;
  }

  function deleteUserData(userId) {
    const d = db();
    const owned = d.workspaces.filter(w => w.ownerId === userId).map(w => w.id);
    d.workspaces = d.workspaces.filter(w => w.ownerId !== userId);
    d.workspaceMembers = d.workspaceMembers.filter(m => m.userId !== userId && !owned.includes(m.workspaceId));
    d.clients = d.clients.filter(c => !owned.includes(c.workspaceId));
    d.clientAccess = d.clientAccess.filter(c => c.userId !== userId && !owned.includes(c.workspaceId));
    d.socialConnections = d.socialConnections.filter(c => c.userId !== userId && !owned.includes(c.workspaceId));
    d.metrics = d.metrics.filter(m => !owned.includes(m.workspaceId));
    for (const key of ['oauthStates', 'syncJobs', 'contentAnalyses', 'referenceCollections', 'aiContexts', 'aiConversations', 'aiMessages', 'aiUsageLog']) d[key] = d[key].filter(x => x.userId !== userId && !owned.includes(x.workspaceId));
    d.referenceItems = d.referenceItems.filter(r => r.userId !== userId && !owned.includes(r.workspaceId));
    d.auditLogs = d.auditLogs.filter(l => !owned.includes(l.workspaceId));
  }
  function exportUserData(userId) {
    const d = db(); const mine = list => list.filter(x => x.userId === userId);
    return { workspaces: d.workspaceMembers.filter(m => m.userId === userId).map(m => ({ role: m.role, workspace: d.workspaces.find(w => w.id === m.workspaceId) || null })), socialConnections: mine(d.socialConnections).map(safeConnection), contentAnalyses: mine(d.contentAnalyses), referenceItems: mine(d.referenceItems).map(safeRef), aiConversations: mine(d.aiConversations), aiMessages: mine(d.aiMessages), aiUsage: mine(d.aiUsageLog) };
  }
  // 4.0 modules (src/v4/api.mjs) register their routes here and reuse the same
  // auth/tenant helpers, so every new endpoint has identical isolation rules.
  function register(method, path, handler) { const keys = []; const re = new RegExp(`^${path.replace(/:[a-zA-Z]+/g, m => { keys.push(m.slice(1)); return '([^/]+)'; })}$`); routes.push({ method, re, keys, handler }); }
  const internal = { db, auth, can, fail, audit, cap, now, lang, recordUsage, overDailyLimit, dailyUsed, stamp, visibleRecord, workspaceItems, platformHistory, mimoSelection, listSources, itemsForSource, sourceLabel, profileFor, groq, readTokens, freshTokens, safeConnection, clientAllowed, headerClientId, membership, engine, hooks, conversationFor, addMessage, persist, LIMITS };
  return { handle, stamp, recordUsage, saveAnalysis, deleteUserData, exportUserData, ensurePersonalWorkspace, overDailyLimit, register, internal, engine, hooks };
}
