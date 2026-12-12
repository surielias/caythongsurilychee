import {drawScene,themes} from './landscape.js';
import {parseLink} from './youtube.js';

const get=id=>document.getElementById(id);
const visible=get('notice');
let noteTimer;
export function note(message){
  visible.textContent=message;visible.classList.add('shown');
  clearTimeout(noteTimer);noteTimer=setTimeout(()=>visible.classList.remove('shown'),2900);
}
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem('noel-'+key))??fallback;} catch{return fallback;}
}
function save(key,value){
  try{localStorage.setItem('noel-'+key,JSON.stringify(value));return true;}catch{return false;}
}
export function openPanel(dialog){
  if(!dialog.open)dialog.showModal();
}
for(const dialog of document.querySelectorAll('dialog')){
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();
  });
}

export function letterbox(send){
  const dialog=get('letter'), message=get('message'), list=read('letters',[]);
  let index=0, confirm=false;
  function ready(){
    get('length').textContent=message.value.length+' / 2000';
    get('send').disabled=!message.value.trim();
  }
  function compose(){
    get('saved').hidden=true;get('compose').hidden=false;
    get('letters').hidden=!list.length;
    dialog.setAttribute('aria-labelledby','letter-title');
    ready();openPanel(dialog);message.focus({preventScroll:true});
  }
  function show(id=0){
    if(!list.length)return compose();
    index=id;
    get('compose').hidden=true;get('saved').hidden=false;
    dialog.setAttribute('aria-labelledby','archive-title');
    const item=list[id];get('text').textContent=item.content;
    get('date').textContent=new Date(item.date).toLocaleString('vi-VN',{dateStyle:'long',timeStyle:'short'});
    get('prev').disabled=id===0;get('next').disabled=id===list.length-1;
    get('number').textContent=(id+1)+' / '+list.length;
    get('forget').textContent='Xóa thư';confirm=false;
    openPanel(dialog);get('text').scrollTop=0;
  }
  get('compose').onsubmit=e=>{
    e.preventDefault();
    if(!message.value.trim())return;
    list.unshift({content:message.value.trim(),date:Date.now()});
    const stored=save('letters',list);
    message.value='';ready();dialog.close();send(stored);
  };
  get('again').onclick=()=>{dialog.close();send(true);};
  get('write').onclick=compose;
  get('letters').onclick=()=>show();
  get('writeMore').onclick=compose;
  get('prev').onclick=()=>show(index-1);get('next').onclick=()=>show(index+1);
  get('forget').onclick=()=>{
    if(!confirm){confirm=true;get('forget').textContent='Xác nhận xóa';return;}
    list.splice(index,1);
    if(!save('letters',list))get('privacy').textContent='Không lưu được thay đổi trên thiết bị này.';
    show(Math.min(index,list.length-1));
  };
  message.addEventListener('input',ready);
  return {show,get hasLetters(){return list.length>0;}};
}

export function audioPanel(onResize){
  const dialog=get('audioBox'), music=get('music'), player=get('player');
  const link=get('link'), hint=get('ytHint'), help=hint.textContent;
  let ambient=false,paused=false;
  function labels(){
    const on=ambient||!player.hidden;
    get('local').classList.toggle('active',ambient);
    get('songs').classList.toggle('active',on);
    get('local').setAttribute('aria-label',ambient?'Tắt Last Christmas':'Bật Last Christmas');
    get('mute').hidden=!on;
  }
  function closeVideo(){
    player.hidden=true;get('video').replaceChildren();labels();onResize();
  }
  function stop(){
    ambient=false;music.pause();closeVideo();labels();dialog.close();
  }
  function update(){
    if(ambient&&!document.hidden&&!paused){
      music.play().catch(e=>{
        if(e.name!=='AbortError'){ambient=false;labels();note('Không phát được đoạn nhạc. Hãy thử lại.');}
      });
    }else music.pause();
  }
  get('local').onclick=()=>{
    closeVideo();ambient=!ambient;paused=false;
    update();labels();dialog.close();
  };
  get('mute').onclick=stop;
  get('stopVideo').onclick=closeVideo;
  get('songs').onclick=()=>{labels();openPanel(dialog);};
  link.oninput=()=>{hint.textContent=help;hint.classList.remove('error');};
  link.value=read('song','');
  get('youtubeForm').onsubmit=e=>{
    e.preventDefault();
    const parsed=parseLink(link.value);
    if(!parsed){
      hint.textContent='Link chưa hợp lệ. Bạn hãy kiểm tra lại đường dẫn YouTube.';
      hint.classList.add('error');link.focus();return;
    }
    ambient=false;music.pause();
    const video=document.createElement('iframe');
    video.title='Trình phát YouTube';
    video.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
    video.referrerPolicy='strict-origin-when-cross-origin';
    video.src=parsed.embed;
    get('watch').href=parsed.watch;
    get('video').replaceChildren(video);player.hidden=false;
    save('song',link.value.trim());dialog.close();labels();onResize();
  };
  document.addEventListener('visibilitychange',update);labels();
  return {pause(state){paused=state;update();},restart(){music.currentTime=0;paused=false;update();}};
}

export function backgrounds(refresh){
  const backdrop=get('backdrop'), snow=get('snowfall'), dim=get('dim');
  const panel=get('wall'), chooser=get('choose');
  const thumbs=panel.querySelector('.thumbs');
  let theme=read('theme',0),photo=null;
  if(!Number.isInteger(theme)||theme<0||theme>4)theme=0;
  snow.checked=read('snow',true);
  dim.value=read('dim',12);
  function darken(){
    backdrop.style.opacity=1-Number(dim.value)/100;
    get('dimmer').hidden=theme===0;
  }
  function paint(){
    const k=Math.min(1.7,devicePixelRatio||1);
    backdrop.width=Math.round(innerWidth*k);backdrop.height=Math.round(innerHeight*k);
    drawScene(backdrop,theme,photo);darken();
  }
  function set(id){
    theme=id;save('theme',id===5?0:id);
    for(const [i,b] of Array.from(thumbs.children).entries())b.setAttribute('aria-pressed',String(id===i));
    paint();refresh();
  }
  themes.forEach((name,id)=>{
    const btn=document.createElement('button'), view=document.createElement('canvas'),label=document.createElement('span');
    view.width=340;view.height=190;drawScene(view,id,null,true);
    label.textContent=name;btn.append(view,label);thumbs.append(btn);
    btn.setAttribute('aria-pressed',String(theme===id));
    btn.onclick=()=>{if(id===5)chooser.click();else set(id);};
  });
  chooser.onchange=async()=>{
    const file=chooser.files?.[0];
    if(!file)return;
    const url=URL.createObjectURL(file),img=new Image();
    try{
      img.src=url;await img.decode();photo=img;
      drawScene(thumbs.lastChild.querySelector('canvas'),5,photo,true);set(5);
      panel.close();note('Ảnh nền chỉ dùng trong lần mở trang này.');
    }catch{panel.close();note('Chưa đọc được ảnh. Thử tệp JPG hoặc PNG nhé.');}
    finally{URL.revokeObjectURL(url);chooser.value='';}
  };
  get('scenes').onclick=()=>openPanel(panel);
  get('applyWall').onclick=()=>panel.close();
  snow.onchange=()=>{save('snow',snow.checked);refresh();};
  dim.oninput=()=>{save('dim',Number(dim.value));darken();};
  return {paint,get snowy(){return snow.checked;}};
}
