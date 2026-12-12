import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sendMail,rawMail,draftLink,loadGoogle} from './gmail.js';
import {openLetter,sealLetter,publicPage} from './gift.js';
import {readFileSync} from 'node:fs';
const to='test@example.com', url=publicPage+'#gift='+await sealLetter('Đỗ Hà','Giáng sinh an lành!');
test('Google encoded mail contains the working link',async()=>{
 const raw=Buffer.from(rawMail(to,url),'base64url').toString();
 const body=Buffer.from(raw.split('\r\n\r\n')[1],'base64').toString();
 assert.ok(body.endsWith(url));assert.ok(!body.includes('Giáng sinh an lành!'));
 assert.equal((await openLetter(url.split('#gift=')[1],'do ha')).body,'Giáng sinh an lành!');
 assert.throws(()=>rawMail(to+'\r\nBcc: person@example.com',url));
 assert.ok(new URL(draftLink(to,url)).searchParams.get('body').endsWith(url));
});
test('expired, failed, unconfirmed and accepted',async t=>{
 const session={token:'test',expires:Date.now()+90000};
 assert.equal(await sendMail(null,to,url),'expired');
 for(const [status,payload,result] of [[401,{},'expired'],[403,{},'denied'],[500,{},'unknown'],[200,{},'unknown'],[200,{id:'ok'},'sent']]){
  const m=t.mock.method(globalThis,'fetch',async (endpoint,init)=>{
   assert.equal(endpoint,'https://gmail.googleapis.com/gmail/v1/users/me/messages/send');
   assert.equal(init.headers.Authorization,'Bearer test');
   return Response.json(payload,{status});
  });
  assert.equal(await sendMail(session,to,url),result);
  assert.equal(m.mock.callCount(),1);m.mock.restore();
 }
});
test('no old login route, no implicit Gmail request',async()=>{
 assert.equal(await loadGoogle(),false);
 for(const f of ['index.html','letters.js','gmail.js','gift.js']){
  assert.doesNotMatch(readFileSync('public/'+f,'utf8'),/chatgpt|\/api\/send|\/api\/session/i);
 }
});
