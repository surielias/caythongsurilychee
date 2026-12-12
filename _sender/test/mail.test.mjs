import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {sealLetter,openLetter,publicPage} from '../web/gift.js';
import app from '../dist/server/index.js';
const site='https://example.org';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0000_receipts.sql','utf8'));
const env={DB:{prepare(sql){
  const st=db.prepare(sql);
  return {bind(...args){return {async run(){return {meta:{changes:st.run(...args).changes}}},async first(){return st.get(...args)}}}};
}}};
let calls=[],behavior=async()=>({status:'success',result:{structuredContent:{id:'example'}}});
const ctx={props:{CONNECTORS:{async invoke(...args){calls.push(args);return behavior();}}}};
const token=await sealLetter('Đỗ Nguyễn Ánh','Chúc mừng Giáng sinh!'.normalize('NFD'));
const valid={token,to:'recipient+test@example.org',consent:true};
function post(data=valid,user='visitor-1',origin=site){
  return app.fetch(new Request(site+'/api/send',{method:'POST',body:JSON.stringify(data),headers:{
    'Origin':origin,'Content-Type':'application/json',...(user?{'oai-authenticated-user-id':user}:{})
  }}),env,ctx);
}
const get=path=>app.fetch(new Request(site+path),env,ctx);
test('Vietnamese letters, wrong name, damaged link and 2,000-character letter',async()=>{
  assert.equal((await openLetter(token,' DO    nguyen anh ')).body,'Chúc mừng Giáng sinh!');
  assert.equal((await openLetter(token,'Đỗ Nguyễn Ánh'.normalize('NFD'))).name,'Đỗ Nguyễn Ánh');
  await assert.rejects(openLetter(token,'Minh Anh'));
  await assert.rejects(openLetter(token.slice(0,-3)+'abc','do nguyen anh'));
  const text='Tuyết trắng! 🎄\n'.repeat(160).slice(0,2000).trim();
  const a=await sealLetter('Ánh',text),b=await sealLetter('Ánh',text);
  assert.notEqual(a,b);
  assert.equal((await openLetter(a,'Anh')).body,text);
});
test('GET, session and files do not send mail',async()=>{
  assert.match(await (await get('/gui')).text(),/<meta name="sender"/);
  assert.equal((await get('/Letter-Italic.woff')).headers.get('content-type'),'font/woff');
  assert.equal((await get('/worker/server.mjs')).status,404);
  assert.equal((await get('/api/send')).status,405);
  assert.equal((await (await get('/api/session')).json()).signedIn,false);
  assert.equal(calls.length,0);
});
test('no cross-origin, anonymous, unconfirmed, oversized or multiple addressee requests',async()=>{
  assert.equal((await post(valid,'')).status,401);
  assert.equal((await post(valid,'me','https://elsewhere.example')).status,403);
  for(const bad of [{consent:false},{to:'a@example.org,b@example.org'},{to:'a@example.org\r\nBcc: b@example.org'},
    {token:'" onclick="x'},{token:'B'.repeat(12500)}]){
    assert.equal((await post({...valid,...bad})).status,400);
  }
  assert.equal(calls.length,0);
});
test('one account, one send, one gift. Concurrent clicks do not resend',async()=>{
  const pair=await Promise.all([post(),post()]);
  assert.ok(pair.some(r=>r.status===200));
  assert.equal((await (await post()).json()).status,'sent');
  assert.equal(calls.length,1);
  const [,action,args]=calls[0];
  assert.equal(action,'send_email');
  assert.equal(args.to,valid.to);
  assert.ok(args.payload.body.content.includes(publicPage+'#gift='+token));
  assert.ok(!args.payload.body.content.includes('Đỗ Nguyễn Ánh'));
  assert.equal((await post(valid,'visitor-2')).status,200);
  assert.equal(calls.length,2);
  const rows=JSON.stringify(db.prepare('SELECT * FROM mail_receipts').all());
  for(const v of [valid.to,token,'visitor-1'])assert.ok(!rows.includes(v));
});
test('consent, disabled and throttled outcomes cannot be mistaken for success',async()=>{
  behavior=async()=>({status:'reauthentication_required'});
  const c=await (await post(valid,'visitor-3')).json();
  assert.match(c.signIn,/^\/signin-with-chatgpt/);
  behavior=async()=>({status:'tool_not_allowed'});
  assert.equal((await post(valid,'visitor-3')).status,503);
  behavior=async()=>({status:'rate_limited',retryAfterMs:45000});
  assert.equal((await post(valid,'visitor-3')).headers.get('retry-after'),'45');
  behavior=async()=>({status:'success',result:{content:[{type:'text',text:'{"id":"test"}'}]}});
  assert.equal((await post(valid,'visitor-3')).status,200);
});
test('unconfirmed send cannot be replayed',async()=>{
  behavior=async()=>{throw Error('uncertain');};
  const before=calls.length;
  assert.equal((await post(valid,'visitor-4')).status,502);
  assert.equal((await post(valid,'visitor-4')).status,409);
  assert.equal(calls.length,before+1);
  behavior=async()=>({status:'success',result:{content:[]}});
  assert.equal((await post(valid,'visitor-5')).status,502);
});
