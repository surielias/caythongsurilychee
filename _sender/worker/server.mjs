const assets=/* ASSETS */{};
const gmail='connector_2128aebfecb84f64a069897515042a44';
const signIn='/signin-with-chatgpt?return_to=%2Fgui';
const recipientPage='https://surielias.github.io/caythongsurilychee/#gift=';
const encoder=new TextEncoder();
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{
  'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...headers
}});
function asset(request,path){
  const file=path==='/'||path==='/gui'?'/index.html':path;
  if(!Object.hasOwn(assets,file))return new Response('Not found',{status:404});
  const [type,encoded]=assets[file];
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  const headers={
    'Content-Type':type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
    'Cache-Control':'no-cache','Content-Length':String(bytes.length)
  };
  if(file==='/index.html'){
    headers['Content-Security-Policy']="default-src 'self'; style-src 'self' 'unsafe-inline'; frame-src https://www.youtube.com https://www.youtube-nocookie.com; img-src 'self' data: blob:; base-uri 'none'; form-action 'self'; object-src 'none'; frame-ancestors 'self' https://chatgpt.com";
  }
  if(type==='audio/mp4'){
    headers['Accept-Ranges']='bytes';
    const match=/^bytes=(\d+)-(\d*)$/.exec(request.headers.get('Range')||'');
    if(match){
      const start=Number(match[1]), end=Math.min(bytes.length-1,Number(match[2]||bytes.length-1));
      if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.length}});
      headers['Content-Range']='bytes '+start+'-'+end+'/'+bytes.length;
      headers['Content-Length']=String(end-start+1);
      return new Response(request.method==='HEAD'?null:bytes.slice(start,end+1),{status:206,headers});
    }
  }
  return new Response(request.method==='HEAD'?null:bytes,{headers});
}
async function readData(request){
  if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json'||
     Number(request.headers.get('content-length'))>9400||!request.body)return null;
  const reader=request.body.getReader(),decoder=new TextDecoder();
  let size=0,text='';
  for(;;){
    const chunk=await reader.read();
    if(chunk.done)break;
    size+=chunk.value.length;
    if(size>9400){await reader.cancel();return null;}
    text+=decoder.decode(chunk.value,{stream:true});
  }
  return JSON.parse(text+decoder.decode());
}
function valid(data){
  if(!data||data.consent!==true||typeof data.to!=='string'||typeof data.token!=='string')return false;
  if(data.to.length>254||data.to.includes('..')||data.to.startsWith('.')||data.to.includes('.@')||
    !/^[A-Za-z0-9.!#$%&'*+/=?^_{}|~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/.test(data.to))return false;
  return /^[A-Za-z0-9_-]{65,8700}$/.test(data.token)&&data.token.length%4!==1;
}
function mail(to,token){
  const url=recipientPage+token;
  const html='<div lang="vi" style="max-width:480px;margin:16px auto;padding:32px 22px;background:#fff8e9;color:#173f32;text-align:center;font:16px/1.6 Arial,sans-serif">'+
    '<div style="font-size:32px;color:#b24434">✦</div>'+
    '<h2 style="font:italic 26px/1.4 Georgia,serif">Có một lá thư dưới cây thông</h2>'+
    '<p>Mình đã để một món quà nhỏ cho bạn. Hãy mở cây thông, chọn một hộp quà bất kỳ rồi nhập tên của bạn để đọc thư.</p>'+
    '<p style="margin:26px 0"><a style="display:inline-block;padding:12px 24px;background:#173f32;color:#fff8e9;border-radius:30px;text-decoration:none" href="'+url+'">Mở cây thông Giáng sinh</a></p>'+
    '<p style="font-size:14px;color:#685e50">Bạn có thể nhập tên không dấu. Không cần đăng nhập để đọc thư.</p></div>';
  return {to,subject:'Một lá thư Giáng sinh dành cho bạn',payload:{mime_type:'text/html',charset:'utf-8',body:{content:html}},response_fields:['id']};
}
function confirmed(outcome){
  if(outcome?.status!=='success')return false;
  const data=outcome.result;
  if(typeof data?.structuredContent?.id==='string'&&data.structuredContent.id)return true;
  for(const part of data?.content||[]){
    if(part.type!=='text')continue;
    try{const item=JSON.parse(part.text);if(typeof item?.id==='string'&&item.id)return true;}catch{}
  }
  return false;
}
async function send(request,user,db,binding){
  const data=await readData(request).catch(()=>null);
  if(!valid(data))return json({status:'invalid'},400);
  if(!binding?.invoke||!db)return json({status:'unavailable'},503);
  const {to,token}=data;
  const digest=await crypto.subtle.digest('SHA-256',encoder.encode(JSON.stringify([user,to.toLowerCase(),token])));
  const key=btoa(String.fromCharCode(...new Uint8Array(digest)));
  const now=Date.now();
  // Reserve once before the external write. No raw message, URL, address or visitor ID is stored.
  const reserved=await db.prepare("INSERT OR IGNORE INTO mail_receipts (fingerprint,state,created_at) VALUES (?, 'pending', ?)").bind(key,now).run();
  if(reserved.meta.changes!==1){
    const prior=await db.prepare('SELECT state FROM mail_receipts WHERE fingerprint=?').bind(key).first();
    return prior?.state==='sent'?json({status:'sent'}):json({status:'unknown'},409);
  }
  let outcome;
  try{outcome=await binding.invoke(gmail,'send_email',mail(to,token));}
  catch{outcome={status:'upstream_error'};}
  if(confirmed(outcome)){
    await db.prepare("UPDATE mail_receipts SET state='sent' WHERE fingerprint=?").bind(key).run();
    return json({status:'sent'});
  }
  const status=outcome?.status;
  if(['reauthentication_required','request_context_expired','invalid_request','connector_access_disabled',
    'tool_not_allowed','tool_not_found','binding_unavailable','rate_limited'].includes(status)){
    await db.prepare("DELETE FROM mail_receipts WHERE fingerprint=? AND state='pending'").bind(key).run();
    if(status==='reauthentication_required')return json({status,signIn},401);
    if(status==='request_context_expired')return json({status:'sign_in_required',signIn},401);
    if(status==='rate_limited'){
      const retryAfter=Math.max(1,Math.ceil((outcome.retryAfterMs||60000)/1000));
      return json({status:'limited',retryAfter},429,{'Retry-After':String(retryAfter)});
    }
    return json({status:'unavailable'},503);
  }
  await db.prepare("UPDATE mail_receipts SET state='unknown' WHERE fingerprint=?").bind(key).run();
  return json({status:'unknown'},502);
}
export default {
  async fetch(request,env,ctx){
    const url=new URL(request.url);
    const user=request.headers.get('oai-authenticated-user-id');
    if(url.pathname==='/api/session'&&request.method==='GET')return json({signedIn:!!user,signIn});
    if(url.pathname==='/api/send'){
      if(request.method!=='POST')return json({status:'invalid'},405);
      if(request.headers.get('Origin')!==url.origin)return json({status:'invalid'},403);
      if(!user)return json({status:'sign_in_required',signIn},401);
      try{
        const response=await send(request,user,env.DB,ctx?.props?.CONNECTORS);
        if(env.DB&&ctx?.waitUntil){
          const cutoff=Date.now()-7*86400000;
          ctx.waitUntil(env.DB.prepare('DELETE FROM mail_receipts WHERE fingerprint IN (SELECT fingerprint FROM mail_receipts WHERE created_at < ? LIMIT 50)').bind(cutoff).run().catch(()=>{}));
        }
        return response;
      }catch{return json({status:'unknown'},503);}
    }
    if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
    return asset(request,url.pathname);
  }
};
