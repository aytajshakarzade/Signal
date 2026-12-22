// Signal Studio 4.0 — AI provider layer.
// Every AI feature calls `chat()` with the same contract
// ({ messages, json, temperature, maxTokens }) → { content, parsed, usage, model, provider }.
// Groq stays the default. Any OpenAI-compatible endpoint can be added through
// environment variables without touching feature code, and a fallback provider
// is tried when the primary one is unavailable (5xx / network), never on 4xx.
//
//   AI_PROVIDER=groq | openai_compatible        (default: groq)
//   AI_FALLBACK_PROVIDER=openai_compatible       (optional)
//   AI_BASE_URL / AI_API_KEY / AI_MODEL          (openai_compatible)
//   GROQ_API_KEY / GROQ_BASE_URL / GROQ_MODEL    (groq)

function openAiCompatible({ name, baseUrl, apiKey, model, fetchImpl }) {
  const base = String(baseUrl || '').replace(/\/+$/, '');
  return {
    name, model, configured: Boolean(base && apiKey && model),
    async chat({ messages, json: wantJson = false, temperature = 0.4, maxTokens = 1400, model: override, tools, timeoutMs=60000 } = {}) {
      let response;
      try {
        response = await fetchImpl(`${base}/chat/completions`, {
          method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: override || model, messages, ...(tools?.length ? { tools, tool_choice: "auto" } : {}), ...(wantJson ? { response_format: { type: 'json_object' } } : {}), ...(name === "groq" && /gpt-oss/.test(override || model) ? { reasoning_effort: "low" } : {}), temperature, max_completion_tokens: maxTokens }),
          signal: AbortSignal.timeout(timeoutMs)
        });
      } catch { throw Object.assign(new Error('AI xidmətinə qoşulmaq mümkün olmadı.'), { status: 503, code: 'ai_provider_unreachable', retryable: true }); }
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw Object.assign(new Error(response.status === 429 ? 'AI sorğu limiti dolub. Bir az sonra yenidən cəhd et.' : 'AI xidməti hazırda cavab vermir. Bir az sonra yenidən cəhd et.'), { status: response.status === 429 ? 429 : 503, code: response.status === 429 ? 'ai_rate_limited' : 'ai_provider_error', retryable: response.status >= 500 });
      const raw = body.choices?.[0]?.message?.content;
      const content = (typeof raw === 'string' ? raw : Array.isArray(raw) ? raw.map(part => part?.text || '').join('') : '').trim();
      const toolCalls = body.choices?.[0]?.message?.tool_calls;
      if (tools?.length && Array.isArray(toolCalls) && toolCalls.length) {
        return { toolCalls, content, usage: body.usage, model: body.model || model, provider: name };
      }
      if (!content) throw Object.assign(new Error('AI boş cavab qaytardı. Yenidən cəhd et.'), { status: 503, code: 'ai_empty_response', retryable: true });
      let parsed = null;
      if (wantJson) {
        try { parsed = JSON.parse(content); }
        catch { const a = content.indexOf('{'), b = content.lastIndexOf('}'); if (a >= 0 && b > a) { try { parsed = JSON.parse(content.slice(a, b + 1)); } catch { /* below */ } } }
        if (!parsed || typeof parsed !== 'object') throw Object.assign(new Error('AI cavabını strukturlaşdırmaq mümkün olmadı. Yenidən cəhd et.'), { status: 502, code: 'ai_invalid_response' });
      }
      return { content, parsed, usage: body.usage || null, model: body.model || override || model, provider: name };
    }
  };
}

export function createAiRouter({ env = process.env, fetchImpl = (...a) => globalThis.fetch(...a) } = {}) {
  const e = k => String(env[k] || '').trim();
  const registry = {
    groq: openAiCompatible({ name: 'groq', baseUrl: e('GROQ_BASE_URL') || 'https://api.groq.com/openai/v1', apiKey: e('GROQ_API_KEY'), model: e('GROQ_MODEL') || 'openai/gpt-oss-20b', fetchImpl }),
    openai_compatible: openAiCompatible({ name: e('AI_PROVIDER_LABEL') || 'openai_compatible', baseUrl: e('AI_BASE_URL'), apiKey: e('AI_API_KEY'), model: e('AI_MODEL'), fetchImpl })
  };
  const primaryName = registry[e('AI_PROVIDER')] ? e('AI_PROVIDER') : 'groq';
  const fallbackName = registry[e('AI_FALLBACK_PROVIDER')] && e('AI_FALLBACK_PROVIDER') !== primaryName ? e('AI_FALLBACK_PROVIDER') : '';
  const primary = registry[primaryName];
  const fallback = fallbackName && registry[fallbackName].configured ? registry[fallbackName] : null;
  const active = primary.configured ? primary : fallback;
  return {
    configured: Boolean(active),
    primary: primaryName, fallback: fallback ? fallbackName : '',
    model: active?.model || '',
    describe: () => ({ primary: primaryName, primaryConfigured: primary.configured, fallback: fallback ? fallbackName : '', model: active?.model || '' }),
    async chat(opts) {
      if (!active) throw Object.assign(new Error('AI xidməti hazırda əlçatan deyil.'), { status: 503, code: 'ai_not_configured' });
      try { return await active.chat(opts); }
      catch (error) {
        if (fallback && active !== fallback && error.retryable) return fallback.chat(opts);
        throw error;
      }
    }
  };
}
