import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openSqliteStore} from '../src/sqlite-store.mjs';
test('legacy migration, writes, deletion and restart',()=>{
 const dir=mkdtempSync(join(tmpdir(),'signal-sql-')); const file=join(dir,'db.sqlite'), legacy=join(dir,'app-data.json');
 const blank=()=>({users:[],sessions:[],content:[]});
 try {
 writeFileSync(legacy,JSON.stringify({users:[{id:'u'}],content:[{id:'a'},{id:'b'}]}));
 let store=openSqliteStore(file,legacy,blank); assert.equal(store.data.users.length,1);
 store.data.content.shift(); store.data.users[0].name='Updated'; store.data.sessions.push({id:'s'}); store.save(store.data); store.close();
 store=openSqliteStore(file,legacy,blank); assert.deepEqual(store.data,{users:[{id:'u',name:'Updated'}],sessions:[{id:'s'}],content:[{id:'b'}]});
 store.data.users=[]; store.save(store.data); store.close(); store=openSqliteStore(file,legacy,blank); assert.equal(store.data.users.length,0);store.close();
 } finally {rmSync(dir,{recursive:true,force:true});}
});
