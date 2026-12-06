// Reports configuration only; performs a real, minimal Groq request when a key is supplied.
// No secrets or provider response bodies are printed. No social account is connected here.
import { loadEnvFile } from 'node:process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const envPath = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envPath)) loadEnvFile(envPath);
const env = name => String(process.env[name] || '').trim();
const providers = {
  YouTube: ['GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET'], Instagram: ['INSTAGRAM_CLIENT_ID','INSTAGRAM_CLIENT_SECRET'],
  Facebook: ['FACEBOOK_APP_ID','FACEBOOK_APP_SECRET'], TikTok: ['TIKTOK_CLIENT_KEY','TIKTOK_CLIENT_SECRET'],
  LinkedIn: ['LINKEDIN_CLIENT_ID','LINKEDIN_CLIENT_SECRET'], Pinterest: ['PINTEREST_APP_ID','PINTEREST_APP_SECRET']
};
for (const [name, keys] of Object.entries(providers)) {
  const missing = keys.filter(k=>!env(k));
  console.log(`${name}: ${missing.length ? 'Missing '+missing.join(', ') : 'Credentials present; user OAuth authorization and live sync not yet verified'}`);
}
if (!env('GROQ_API_KEY')) { console.log('Groq: missing GROQ_API_KEY. Create your key at https://console.groq.com/keys and add it to .env.'); process.exitCode=1; }
else {
  const model = env('GROQ_MODEL') || 'openai/gpt-oss-20b';
  const base = 'https://api.groq.com/openai/v1'; // deliberately fixed to official endpoint
  const headers = { Authorization: `Bearer ${env('GROQ_API_KEY')}`, 'Content-Type':'application/json' };
  try {
    const list = await fetch(`${base}/models`,{ headers, signal:AbortSignal.timeout(15000) });
    if (!list.ok) throw new Error(`models HTTP ${list.status}`);
    const models = new Set((await list.json()).data?.map(m=>m.id));
    for (const [type,id] of [['Text',model],['Vision',env('GROQ_VISION_MODEL')],['Audio',env('GROQ_TRANSCRIPTION_MODEL')]]) if(id) console.log(`Groq ${type}: ${models.has(id)?'listed':'not listed'} (${id})`);
    if (!models.has(model)) throw new Error('configured text model not available');
    const r = await fetch(`${base}/chat/completions`,{method:'POST',headers,body:JSON.stringify({model,messages:[{role:'user',content:'Reply with OK.'}],max_completion_tokens:64}),signal:AbortSignal.timeout(25000)});
    if(!r.ok) throw new Error(`chat HTTP ${r.status}`);
    const result=await r.json(); if(!result.choices?.length) throw new Error('no choices in response');
    console.log('Groq: live text completion request succeeded. Vision and audio were not called.');
  } catch (e) { console.log(`Groq: live check failed (${e.message}). Check network, account permissions, model and quota.`); process.exitCode=1; }
}
