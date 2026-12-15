// Durable single-writer compatibility store for the existing collection model.
// The remote database is authoritative. No fallback to ephemeral storage.
const stmt = (sql, args = [], want_rows = false) => ({sql, args: args.map(v => typeof v === 'number' ? {type:'integer',value:String(v)} : {type:'text',value:String(v)}), want_rows});
const ok = step => ({type:'ok',step});
export function tursoTransport({url, token, fetchImpl = fetch}) {
  const u = new URL(String(url || '').replace(/^libsql:/,'https:'));
  if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash || u.pathname !== '/') throw new Error('Invalid TURSO_DATABASE_URL');
  if (!token) throw new Error('TURSO_AUTH_TOKEN is required');
  const endpoint = new URL('/v2/pipeline',u).href;
  async function request(requests) {
    const response = await fetchImpl(endpoint,{method:'POST',redirect:'error',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({baton:null,requests:[...requests,{type:'close'}]}),signal:AbortSignal.timeout(25000)});
    if (!response.ok) throw new Error(`Turso HTTP ${response.status}`);
    const b=await response.json();
    if (!Array.isArray(b.results)||b.results.length!==requests.length+1||b.results.some(r=>r.type!=='ok')) throw new Error('Turso pipeline failed');
    return b.results.slice(0,-1).map(r=>r.response);
  }
  async function query(sql,args=[]){const [r]=await request([{type:'execute',stmt:stmt(sql,args,true)}]);if(!Array.isArray(r.result?.rows))throw new Error('Invalid Turso response');return r.result.rows.map(row=>row.map(v=>v.type==='integer'?Number(v.value):v.value));}
  async function transaction(statements,write=true){
    const steps=[{stmt:stmt(write?'BEGIN IMMEDIATE':'BEGIN')}];
    for (const s of statements) steps.push({condition:ok(steps.length-1),stmt:s});
    const commit=steps.length;steps.push({condition:ok(commit-1),stmt:stmt('COMMIT')});
    steps.push({condition:{type:'and',conds:[ok(0),{type:'not',cond:ok(commit)}]},stmt:stmt('ROLLBACK')});
    const [r]=await request([{type:'batch',batch:{steps}}]);
    if (!r.result?.step_results?.[commit] || r.result.step_errors?.some(Boolean)) throw new Error('Turso transaction rejected (possible conflicting writer or quota)');
  }
  return {query,transaction};
}
export async function openTursoStore({url,token,blank,transport,importData,maxPending=128}) {
  const remote=transport||tursoTransport({url,token});
  await remote.transaction([
    stmt('CREATE TABLE IF NOT EXISTS app_records (collection TEXT NOT NULL, position INTEGER NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)), PRIMARY KEY(collection,position)) WITHOUT ROWID'),
    stmt('CREATE TABLE IF NOT EXISTS signal_revision (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL)'),
    stmt('INSERT OR IGNORE INTO signal_revision VALUES (1,0)')]);
  const revisionNow=async()=>{const rows=await remote.query('SELECT revision FROM signal_revision WHERE id=1');const v=rows[0]?.[0];if(!Number.isSafeInteger(v)||v<0)throw new Error('Invalid Turso revision');return v;};
  let revision=await revisionNow();
  const data=blank(); const previous=new Map(Object.keys(data).map(k=>[k,[]]));
  async function loadCollection(key) {
    let offset = 0;
    for (;;) {
      const rows = await remote.query('SELECT position,payload FROM app_records WHERE collection=? AND position>=? ORDER BY position LIMIT 250', [key, offset]);
      for (const [position, payload] of rows) {
        if (position !== offset++) throw new Error('Turso record sequence invalid');
        data[key].push(JSON.parse(payload));
        previous.get(key).push(payload);
      }
      if (rows.length < 250) return;
    }
  }
  // Bound concurrent reads and keep the revision check around the whole snapshot.
  const collections = Object.keys(data);
  for (let start = 0; start < collections.length; start += 4) {
    await Promise.all(collections.slice(start, start + 4).map(loadCollection));
  }
  if(await revisionNow()!==revision)throw new Error('Database changed during startup; restart required');
  let pending=0,tail=Promise.resolve(),failure=null;
  function save(next){
    if(failure)throw failure;
    const writes=[];const snapshots=new Map();
    for(const [k,old] of previous){
      if(!Array.isArray(next[k]))throw new Error('Invalid collection');
      const rows=next[k].map(x=>JSON.stringify(x));const changed=[];
      for(let i=0;i<rows.length;i++)if(rows[i]!==old[i])changed.push([i,rows[i]]);
      let group=[],size=0;
      const add=()=>{if(group.length)writes.push(stmt("INSERT INTO app_records(collection,position,payload) SELECT ?,json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?) WHERE 1 ON CONFLICT(collection,position) DO UPDATE SET payload=excluded.payload",[k,JSON.stringify(group)]));group=[];size=0;};
      for(const row of changed){const bytes=Buffer.byteLength(row[1]);if(group.length>=100||size+bytes>200000)add();group.push(row);size+=bytes;}add();
      if(rows.length<old.length)writes.push(stmt('DELETE FROM app_records WHERE collection=? AND position>=?',[k,rows.length]));snapshots.set(k,rows);
    }
    if(!writes.length)return;
    if(pending>=maxPending)throw new Error('Turso write queue full');
    const expected=revision++;
    // NOT NULL guard aborts the entire transaction if another process has written since our snapshot.
    writes.unshift(stmt('UPDATE signal_revision SET revision=CASE WHEN revision=? THEN revision+1 ELSE NULL END WHERE id=1',[expected]));
    for(const [k,v] of snapshots)previous.set(k,v);
    pending++;
    tail=tail.then(()=>remote.transaction(writes)).finally(()=>{pending--;});
    // Mark a failure even when a background caller does not await flush().
    tail.catch(e=>{failure=e;});
  }
  const flush=()=>tail;
  if(importData){
    if(revision!==0 || Object.values(data).some(v=>v.length))throw new Error('Refusing to import over a nonempty Turso database');
    for(const k of Object.keys(data))if(Object.hasOwn(importData,k)){if(!Array.isArray(importData[k]))throw new Error('Invalid import');data[k]=importData[k];}
    save(data);await flush();
  }
  return {data,save,flush,get pending(){return pending;},get failed(){return Boolean(failure);}};
}
