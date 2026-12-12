import {googleClientId} from './google-config.js';
const scope='https://www.googleapis.com/auth/gmail.send';
const subject='Một lá thư Giáng sinh dành cho bạn';
const message=url=>'Mình đã để một món quà dưới cây thông. Mở link bên dưới, chạm vào một hộp quà bất kỳ rồi nhập tên của bạn để đọc thư nhé. Bạn có thể viết tên không dấu.\r\n\r\n'+url;
let loading;
export function loadGoogle(){
  if(!googleClientId)return Promise.resolve(false);
  if(!loading)loading=new Promise(resolve=>{
    const script=document.createElement('script');
    script.src='https://accounts.google.com/gsi/client';
    script.async=true;
    script.onload=()=>resolve(!!window.google?.accounts?.oauth2);
    script.onerror=()=>resolve(false);
    setTimeout(()=>resolve(false),10000);
    document.head.append(script);
  });
  return loading;
}
export function authorize(){
  return new Promise((resolve,reject)=>{
    const oauth=window.google.accounts.oauth2;
    const client=oauth.initTokenClient({
      client_id:googleClientId,scope,include_granted_scopes:false,
      callback:r=>{
        if(r.error||!r.access_token||!oauth.hasGrantedAllScopes(r,scope))return reject(Error('permission'));
        resolve({token:r.access_token,expires:Date.now()+Number(r.expires_in)*1000-30000});
      },error_callback:()=>reject(Error('popup'))
    });
    client.requestAccessToken({prompt:'select_account'});
  });
}
function b64(text){return btoa(String.fromCharCode(...new TextEncoder().encode(text)));}
export function draftLink(to,url){
  const q=new URLSearchParams({view:'cm',fs:'1',to,su:subject,body:message(url)});
  return 'https://mail.google.com/mail/?'+q;
}
export function rawMail(to,url){
  if(to.length>254||!/^[a-z0-9.!#$%&'*+/=?^_{}|~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(to))throw Error('address');
  const mime=['To: '+to,'Subject: =?UTF-8?B?'+b64(subject)+'?=','MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',
    b64(message(url)).match(/.{1,76}/g).join('\r\n')].join('\r\n');
  return b64(mime).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
export async function sendMail(session,to,url){
  if(!session||Date.now()>=session.expires)return 'expired';
  let raw;
  try{raw=rawMail(to,url);}catch{return 'address';}
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),35000);
  try{
    const r=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',{
      method:'POST',headers:{Authorization:'Bearer '+session.token,'Content-Type':'application/json'},
      body:JSON.stringify({raw}),signal:abort.signal
    });
    if(r.status===401)return 'expired';
    if(r.status===400)return 'address';
    if(r.status===403||r.status===429)return 'denied';
    return r.ok&&(await r.json()).id?'sent':'unknown';
  }catch{return 'unknown';}finally{clearTimeout(timer);}
}
