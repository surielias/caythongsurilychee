import {simpleName,sealLetter,openLetter,validToken,publicPage,senderPage} from './gift.js';

const get=id=>document.getElementById(id);
const hosted=location.origin===new URL(senderPage).origin||document.querySelector('meta[name="sender"]')!==null;
const giftToken=()=>location.hash.startsWith('#gift=')?location.hash.slice(6):'';
const dateLabel=date=>new Date(date).toLocaleString('vi-VN',{dateStyle:'long',timeStyle:'short'});
function report(element,text=''){
  element.textContent=text;
  element.hidden=!text;
}
function incoming(){
  const gift=get('gift'), form=get('unlock'), status=get('giftStatus'), name=get('keyName');
  let attempt=0;
  function update(){
    ++attempt;
    gift.close();
    get('invitation').hidden=!giftToken();
  }
  function receive(){
    ++attempt;
    const token=giftToken(),valid=validToken(token);
    get('received').hidden=true;
    get('emptyGift').hidden=valid;
    form.hidden=!valid;
    name.value='';
    report(status);
    get('unseal').disabled=false;
    get('giftTitle').textContent=valid?'Quà dành cho ai?':token?'Link chưa đầy đủ':'Bạn có thư?';
    if(!valid)get('emptyHint').textContent=token?
      'Hãy mở lại toàn bộ đường link trong thư hoặc nhờ người gửi chia sẻ lại.':
      'Hãy mở đường link riêng trong email hoặc tin nhắn của người gửi, rồi chạm vào một hộp quà bất kỳ.';
    gift.showModal();
    if(valid)name.focus();
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    if(get('unseal').disabled)return;
    const key=name.value.trim().normalize('NFC');
    if(!simpleName(key)){report(status,'Bạn nhập tên trước nhé.');return;}
    if(!crypto.subtle){report(status,'Hãy mở link bằng trình duyệt hỗ trợ HTTPS.');return;}
    const n=++attempt;
    get('unseal').disabled=true;
    report(status,'Đang mở quà…');
    try{
      const letter=await openLetter(giftToken(),key);
      if(n!==attempt||!gift.open)return;
      get('giftTitle').textContent='Gửi '+letter.name+',';
      get('written').textContent=dateLabel(letter.date);
      get('bodyText').textContent=letter.body;
      form.hidden=true;
      get('received').hidden=false;
      get('bodyText').scrollTop=0;
      gift.scrollTop=0;
      get('bodyText').focus({preventScroll:true});
      get('invitation').hidden=true;
    }catch{
      if(n!==attempt)return;
      report(status,typeof DecompressionStream==='undefined'?
        'Hãy thử mở bằng phiên bản Chrome hoặc Safari mới hơn.':
        'Chưa mở được thư. Kiểm tra lại tên người gửi đã ghi và đường link nhé.');
      name.focus();name.select();
    }finally{if(n===attempt)get('unseal').disabled=false;}
  };
  gift.addEventListener('close',()=>{
    ++attempt;
    get('bodyText').textContent='';
    get('giftTitle').textContent='Quà dành cho ai?';
    name.value='';
  });
  get('readDone').onclick=()=>gift.close();
  get('give').onclick=()=>{gift.close();get('write').click();get('byLink').click();};
  get('invitation').onclick=receive;
  window.addEventListener('hashchange',update);
  update();
  return receive;
}

export function createLetters(send,read,save){
  const dialog=get('letter'), form=get('compose'), body=get('message'), recipient=get('recipient');
  const address=get('address'),login=get('login'),action=get('send'),status=get('sendStatus');
  const archive=read('letters',[]), receive=incoming();
  const methods={personal:'Gửi lên ngôi sao ✦',byMail:'Gửi bằng Gmail của tôi',byLink:'Tạo link nhận thư'};
  let index=0,confirm=false,mode='personal',busy=false,session=null,envelope=null,uncertain=false,retryAt=0;
  function ready(){
    get('length').textContent=body.value.length+' / 2000';
    const share=mode!=='personal',email=mode==='byMail';
    action.disabled=busy||!body.value.trim()||(share&&!simpleName(recipient.value))||
      (email&&(!address.value||!session?.signedIn||!login.hidden||uncertain||Date.now()<retryAt));
    action.textContent=busy?(email?'Đang gửi…':'Đang tạo…'):methods[mode];
    for(const input of [body,recipient,address])input.readOnly=busy;
    for(const id of [...Object.keys(methods),'letters'])get(id).disabled=busy;
    dialog.querySelector('.close').disabled=busy;
  }
  const draftKey='noel-pending';
  function rememberDraft(){
    try{
      sessionStorage.setItem(draftKey,JSON.stringify({body:body.value,name:recipient.value,email:address.value,time:Date.now()}));
    }catch{}
  }
  login.onclick=rememberDraft;
  function connect(data){
    const reauth=data.status==='reauthentication_required';
    login.href=data.signIn;
    login.hidden=false;
    login.textContent=reauth?'Kết nối Gmail':'Đăng nhập để gửi';
    get('connection').textContent=reauth?'Kết nối Gmail của bạn, rồi nhấn gửi lại.':
      'Đăng nhập ChatGPT và cho phép dùng Gmail của bạn. Sau đó, bạn tự xác nhận gửi.';
    ready();
  }
  async function identify(){
    get('connection').textContent='Đang kiểm tra đăng nhập…';
    login.hidden=true;session=null;
    try{
      const response=await fetch('/api/session',{cache:'no-store'});
      const result=await response.json();
      if(!response.ok||typeof result.signedIn!=='boolean')throw Error();
      session=result;
      if(!result.signedIn)connect(result);
      else get('connection').textContent='Link mở thư sẽ được gửi từ Gmail bạn kết nối với ChatGPT.';
    }catch{
      get('connection').textContent='Chưa kiểm tra được đăng nhập. Hãy thử lại hoặc chọn Tạo link.';
    }
    ready();
  }
  function select(method,focus=true){
    if(busy)return;
    if(method==='byMail'&&!hosted){
      // A URL fragment is read and removed by the composer before sign-in.
      const draft=body.value||recipient.value?encodeURIComponent(JSON.stringify([body.value,recipient.value])):'';
      location.assign(senderPage+(draft?'#soan='+draft:''));
      return;
    }
    mode=method;
    const share=mode!=='personal', email=mode==='byMail';
    for(const id of Object.keys(methods))get(id).setAttribute('aria-pressed',String(id===mode));
    form.classList.toggle('sharing',share);
    get('addressee').hidden=!share;
    get('mailFields').hidden=!email;
    recipient.required=share;recipient.disabled=!share;
    address.required=email;address.disabled=!email;
    get('letter-title').textContent=share?'Thư Giáng sinh':'Gửi ngôi sao,';
    get('privacy').textContent=share?'Ai có link và đoán được tên đều có thể đọc thư.':'Thư chỉ lưu trong trình duyệt này.';
    report(status,email&&uncertain?'Hãy kiểm tra mục Đã gửi của Gmail trước khi tiếp tục.':'');
    if(email)identify();
    ready();
    if(focus)(share?recipient:body).focus({preventScroll:true});
  }
  for(const id of Object.keys(methods))get(id).onclick=()=>select(id);
  function compose(){
    get('saved').hidden=true;form.hidden=false;
    get('letters').hidden=!archive.length;
    dialog.setAttribute('aria-labelledby','letter-title');
    ready();dialog.showModal();
    dialog.scrollTop=0;
    (mode==='personal'?body:recipient).focus({preventScroll:true});
  }
  function show(id=0){
    if(!archive.length)return compose();
    index=id;
    form.hidden=true;get('saved').hidden=false;
    dialog.setAttribute('aria-labelledby','archive-title');
    const item=archive[id];
    get('text').textContent=item.content.normalize('NFC');
    get('date').textContent=(item.name?'Gửi '+item.name+' · ':'')+dateLabel(item.date);
    get('prev').disabled=id===0;get('next').disabled=id===archive.length-1;
    get('number').textContent=(id+1)+' / '+archive.length;
    get('forget').textContent='Xóa thư';confirm=false;
    get('share').hidden=!item.token;get('copyText').hidden=true;
    get('copied').textContent='';
    if(!dialog.open)dialog.showModal();
    get('text').scrollTop=0;dialog.scrollTop=0;
  }
  async function copy(token){
    const url=publicPage+'#gift='+token;
    try{await navigator.clipboard.writeText(url);return true;}catch{return false;}
  }
  get('copy').onclick=async()=>{
    const token=archive[index]?.token;
    if(!token)return;
    const ok=await copy(token);
    if(archive[index]?.token!==token)return;
    get('copied').textContent=ok?'Đã sao chép link.':'Chọn và sao chép đường link bên dưới.';
    if(!ok){
      const field=get('copyText');
      field.value=publicPage+'#gift='+token;field.hidden=false;field.select();
    }
  };
  function persist(){
    // Keep email letters in memory only. A shared browser must not retain them after reload.
    return save('letters',archive.filter(item=>!item.transient));
  }
  function finish(item,notice,openArchive=false){
    archive.unshift(item);
    const stored=item.transient?false:persist();
    body.value='';recipient.value='';address.value='';
    try{sessionStorage.removeItem(draftKey);}catch{}
    envelope=null;uncertain=false;busy=false;ready();dialog.close();
    send(stored,notice,openArchive?()=>show(0):null);
  }
  async function deliver(to,token){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),45000);
    let result;
    try{
      const response=await fetch('/api/send',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({to,token,consent:true}),signal:controller.signal});
      result=await response.json();
      if(response.ok&&result.status==='sent')return true;
    }catch{}finally{clearTimeout(timer);}
    switch(result?.status){
      case 'sign_in_required':
      case 'reauthentication_required':
        connect(result);return false;
      case 'invalid':
        report(status,'Kiểm tra lại địa chỉ email của một người nhận.');return false;
      case 'limited':{
        const seconds=Math.min(3600,Math.max(1,Number(result.retryAfter)||60));
        retryAt=Date.now()+seconds*1000;
        setTimeout(()=>{if(Date.now()>=retryAt){report(status);ready();}},seconds*1000+100);
        report(status,'Bạn có thể thử lại sau '+seconds+' giây hoặc tạo link để chia sẻ.');return false;
      }
      case 'unavailable':
        report(status,'Gmail chưa cho phép gửi. Bạn có thể chọn Tạo link và tự chia sẻ.');return false;
      default:
        uncertain=true;
        report(status,'Chưa xác nhận được kết quả. Hãy kiểm tra mục Đã gửi trong Gmail để tránh gửi trùng.');
        return false;
    }
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    if(action.disabled||busy||!form.reportValidity())return;
    const content=body.value.trim().normalize('NFC'),date=Date.now();
    if(mode==='personal')return finish({content,date});
    const name=recipient.value.trim().normalize('NFC');
    busy=true;report(status);ready();
    try{
      envelope??=await sealLetter(name,content);
      const item={name,content,date,token:envelope};
      if(mode==='byLink'){
        const copied=await copy(envelope);
        finish(item,copied?'Đã sao chép link. Chạm vào sao để lấy lại.':'Đã tạo link. Hãy sao chép để chia sẻ.',!copied);
      }else if(await deliver(address.value.trim(),envelope)){
        finish({...item,transient:true},'Gmail đã gửi link mở thư.');
      }
    }catch{
      report(status,'Chưa tạo được link. Hãy kiểm tra trình duyệt và độ dài thư.');
    }finally{busy=false;ready();}
  };
  dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
  form.oninput=()=>{if(busy)return;envelope=null;uncertain=false;report(status);ready();};
  get('again').onclick=()=>{dialog.close();send(true);};
  get('write').onclick=()=>{if(!busy)compose();};
  get('letters').onclick=()=>show();
  get('writeMore').onclick=compose;
  get('prev').onclick=()=>show(index-1);get('next').onclick=()=>show(index+1);
  get('forget').onclick=()=>{
    if(!confirm){confirm=true;get('forget').textContent='Xác nhận xóa';return;}
    archive.splice(index,1);
    if(!persist())get('privacy').textContent='Không lưu được thay đổi trên thiết bị này.';
    show(Math.min(index,archive.length-1));
  };
  if(hosted&&location.pathname==='/gui'&&!giftToken()){
    const handoff=location.hash.startsWith('#soan=')?location.hash.slice(6):'';
    history.replaceState(null,'','/gui');
    try{
      const draft=JSON.parse(sessionStorage.getItem(draftKey));
      sessionStorage.removeItem(draftKey);
      if(handoff){
        const [text,name]=JSON.parse(decodeURIComponent(handoff));
        if(typeof text==='string'&&typeof name==='string'){
          body.value=text.slice(0,2000);recipient.value=name.slice(0,80);
        }
      }else if(draft&&Date.now()-draft.time<1800000){
        body.value=draft.body;recipient.value=draft.name;address.value=draft.email;
      }
    }catch{}
    select('byMail',false);compose();
  }
  return {show,receive,get hasLetters(){return archive.length>0;},get incoming(){return !!giftToken();}};
}
