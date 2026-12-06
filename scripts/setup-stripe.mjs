import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const file = fileURLToPath(new URL('../.env', import.meta.url));
let raw = readFileSync(file, 'utf8');
const values = Object.fromEntries([...raw.matchAll(/^([A-Z_0-9]+)\s*=([^\r\n]*)/gm)].map(m=>[m[1],m[2].trim().replace(/^(['"])(.*)\1$/,'$2')]));
const key = values.STRIPE_SECRET_KEY || process.env.SIGNAL_STRIPE_SETUP_KEY || '';
const wh = values.STRIPE_WEBHOOK_SECRET || process.env.SIGNAL_STRIPE_SETUP_WEBHOOK || '';
if (!/^sk_test_[A-Za-z0-9]+$/.test(key)) { console.error('Stripe sandbox üçün sk_test_... açarı tələb olunur. Mövcud live açarlar dəyişdirilmir.'); process.exit(1); }
if (wh && !/^whsec_[A-Za-z0-9]+$/.test(wh)) { console.error('Webhook signing secret formatı düzgün deyil.'); process.exit(1); }
async function get(path, params={}) {
 const response=await fetch(`https://api.stripe.com/v1${path}?${new URLSearchParams(params)}`,{headers:{Authorization:`Bearer ${key}`},signal:AbortSignal.timeout(20000)});
 if(!response.ok) throw Error(`Stripe API HTTP ${response.status}`);
 return response.json();
}
async function all(path,params) {const out=[]; let cursor; do {const page=await get(path,{...params,limit:'100',...(cursor?{starting_after:cursor}:{})}); out.push(...page.data); cursor=page.has_more?page.data.at(-1)?.id:null;}while(cursor);return out;}
try {
 const products=await all('/products',{active:'true'});
 const found={};
 for(const [plan,name,amount] of [['GO','Signal Studio Go',900],['PRO','Signal Studio Pro',1900]]){
  const matches=products.filter(p=>p.name===name && p.livemode===false);
  if(matches.length!==1) throw Error(`${name}: unikal aktiv sandbox məhsulu tapılmadı.`);
  const prices=await all('/prices',{product:matches[0].id,active:'true',type:'recurring'});
  const valid=prices.filter(p=>p.livemode===false && p.currency==='usd' && p.unit_amount===amount && p.recurring?.interval==='month' && p.recurring?.interval_count===1 && p.recurring?.usage_type==='licensed');
  const saved=values[`STRIPE_PRICE_${plan}`];
  if(saved && !valid.some(p=>p.id===saved)) throw Error(`${name}: mövcud Price ID uyğun deyil; avtomatik dəyişdirilmədi.`);
  if(!saved && valid.length!==1) throw Error(`${name}: unikal uyğun aylıq qiymət tapılmadı.`);
  found[`STRIPE_PRICE_${plan}`]=saved||valid[0].id;
 }
 function fill(k,v){if(!v||values[k])return;const re=new RegExp(`^${k}=[^\\r\\n]*`,'m');raw=re.test(raw)?raw.replace(re,`${k}=${v}`):raw+`\n${k}=${v}\n`;}
 fill('STRIPE_SECRET_KEY',key); fill('STRIPE_PRICE_GO',found.STRIPE_PRICE_GO);fill('STRIPE_PRICE_PRO',found.STRIPE_PRICE_PRO);fill('STRIPE_WEBHOOK_SECRET',wh);
 writeFileSync(file,raw,{mode:0o600});
 console.log('Stripe sandbox: Go $9/ay və Pro $19/ay təsdiqləndi. Yalnız boş Stripe sahələri dolduruldu.');
 if(!wh)console.log('Webhook signing secret hələ tələb olunur.');
} catch(e){console.error('Stripe setup:', e.message);process.exitCode=1;}
