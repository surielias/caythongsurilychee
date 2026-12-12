import { randomSource, TAU, makeDisplay, clamp, sin, cos } from './render.js';
import { frame } from './tree.js';
import { backgrounds, letterbox, audioPanel, note } from './ui.js';
import { lightShow } from './magic.js';

const get=id=>document.getElementById(id);
const scene=get('scene'), sky=get('sky'), star=get('star');
const screen=document.querySelector('main');
const display=makeDisplay(scene,get('light'));
const backdrop=sky.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let width,height,scale,flakes=[],dirty=true;
let elapsed=reduced?11.6:0,paused=reduced,clock=0,last=0,previous=-1;
let turn=0,drag=null,velocity=0,cx,cy,starX,starY,held=false,stored=true;
let fxEnd=0,deliveryNote='',afterFlight=null;
const magic=lightShow(get('magic'),reduced,()=>{
  held=true;
  screen.classList.remove('flying');
  screen.querySelector('.controls').inert=false;
  note(deliveryNote||(stored?'Chạm vào ngôi sao để đọc lại thư.':'Thư chỉ được giữ trong lần mở này.'));
  afterFlight?.();afterFlight=null;dirty=true;
  reveal();
});
const letters=letterbox((ok,notice='',after=null)=>{
  if(magic.flying)return;
  deliveryNote=notice;afterFlight=after;stored=ok;held=false;elapsed=Math.max(elapsed,3.04);dirty=true;
  screen.classList.add('flying');
  get('notice').classList.remove('shown');
  get('invitation').hidden=true;
  screen.querySelector('.controls').inert=true;
  magic.send(clock);
});
if(letters.incoming)elapsed=11.6;
const presents=[
  [-157,149,52,65,4.84,'tím'],[-87,190,69,68,5.64,'xanh lá'],
  [0,203,46,43,6.40,'đỏ ở giữa'],[89,185,66,58,3.25,'xanh dương'],[162,151,58,66,4.01,'đỏ bên phải']
].map(([x,y,w,h,at,color])=>{
  const button=document.createElement('button');
  button.className='present';button.hidden=true;
  button.setAttribute('aria-label','Mở hộp quà '+color);
  button.onclick=()=>{
    if(magic.flying)return;
    tap(cx+x*scale,cy+y*scale,true);
    letters.receive();
  };
  get('presents').append(button);
  return {button,x,y,w,h,at};
});
const audio=audioPanel(size);
const wall=backgrounds(()=>{dirty=true;});
function size(){
  width=screen.clientWidth;height=screen.clientHeight;
  const full=!!document.fullscreenElement;
  const mobile=width<=760;
  const inset=full?0:height<551?54:mobile?Math.max(84,window.innerHeight-get('write').getBoundingClientRect().top+9):80;
  const video=!get('player').hidden;
  const above=video&&matchMedia('(max-width:1149px) and (orientation:portrait), (max-width:790px) and (min-aspect-ratio:1/1) and (max-aspect-ratio:6/5)').matches;
  const left=video&&!above&&width<1150?250:0;
  const top=above?get('player').getBoundingClientRect().bottom+4:0;
  const available=Math.max(110,height-inset-top);
  scale=Math.min(available*(full?.889:.924)/470,(width-left)*.923/410);
  cx=width/2+left/2;cy=top+available/2;
  for(const {button,x,y,w,h} of presents){
    Object.assign(button.style,{left:cx+x*scale+'px',top:cy+y*scale+'px',
      width:Math.max(40,w*scale)+'px',height:Math.max(40,h*scale)+'px'});
  }
  const ratio=Math.min(1.5,window.devicePixelRatio||1);
  sky.width=Math.round(width*ratio);sky.height=Math.round(height*ratio);
  backdrop.setTransform(ratio,0,0,ratio,0,0);
  Object.assign(scene.parentElement.style,{left:cx+'px',top:cy+'px',width:576*scale+'px',height:537.6*scale+'px'});
  const hit=Math.max(44,57*scale)+'px';
  star.style.width=star.style.height=hit;
  wall.paint();magic.resize(width,height);
  const random=randomSource(517);
  flakes=[];
  const count=Math.min(1800,Math.round(335*(width/scale/576)*(height/scale/538)));
  for(let i=0;i<count;i++){
    const depth=random();
    flakes.push({x:random(),y:random(),phase:TAU*random(),depth,
      v:32+depth*52+random()*28, w:.44+random()*.65, l:.41+random()*.56});
  }
  dirty=true;
}
function snow(t){
  backdrop.clearRect(0,0,width,height);
  if(!wall.snowy)return;
  const small=Math.max(.72,scale);
  const spanY=height+10*small;
  for(const flake of flakes){
    const {x,y,phase,depth,v,w,l}=flake;
    const px=(x*width+small*(sin(t*w+phase)*9+3*t+3*cos(1.3*t+phase*3))+width)%width;
    const py=(y*spanY+t*v*scale)%spanY-5*small;
    const fade=clamp(5.6*(1-py/height));
    const b=l*(.68+.22*sin(phase+1.7*t))*fade;
    const edge=(.69+depth*1.13)*small;
    backdrop.fillStyle='rgba(211,233,255,'+b+')';
    backdrop.fillRect(Math.round(px),Math.round(py),edge,edge);
    if(depth>.93){
      backdrop.fillStyle='rgba(161,205,255,'+b*.17+')';
      backdrop.fillRect(px-edge*.67,py-edge*.67,edge*2.34,edge*2.34);
    }
  }
}
function paint(now){
  if(!last||document.hidden)last=now;
  const dt=(now-last)*.001;
  clock+=dt;
  if(!paused){
    elapsed+=dt;
    if(!drag&&Math.abs(velocity)>.005){
      turn+=velocity*dt;velocity*=Math.exp(-4.7*dt);
    }
  }
  last=now;
  const tick=Math.floor(elapsed*30+.001),t=tick/30;
  if(previous!==tick||dirty){
    snow(t);frame(t,turn);display();
    starX=cx+4.24*scale*cos(1.09*(t-2.945));
    starY=cy+(89.5-537.6*.542)*scale;
    star.style.left=starX+'px';star.style.top=starY+'px';
    star.hidden=t<2.56||magic.flying;
    for(const {button,at} of presents)button.hidden=t<at||magic.flying;
    previous=tick;
  }
  if(held&&!letters.hasLetters){held=false;fxEnd=clock+.1;}
  if((t>2.68&&letters.hasLetters&&!magic.flying)||magic.flying||fxEnd>clock||dirty){
    magic.draw(clock,starX,starY,cx,cy,scale,held&&t>2.68&&letters.hasLetters);
    if(!magic.flying&&t>2.68&&letters.hasLetters)held=true;
  }
  if(!magic.flying&&t>2.56&&star.hidden)star.hidden=false;
  dirty=false;requestAnimationFrame(paint);
}
let hide;
function reveal(){
  clearTimeout(hide);screen.classList.add('visible');
  hide=setTimeout(()=>screen.classList.remove('visible'),2300);
}
function label(id,on,name,shortcut){
  const button=get(id);
  button.classList.toggle('active',on);
  button.setAttribute('aria-label',name);
  button.title=name+' ('+shortcut+')';
}
function labels(){
  screen.classList.toggle('paused',paused);
  label('pause',paused,paused?'Tiếp tục':'Tạm dừng','Space');
  label('expand',!!document.fullscreenElement,document.fullscreenElement?'Thoát toàn màn hình':'Toàn màn hình','F');
}
function pause(){
  paused=!paused;labels();audio.pause(paused);reveal();
}
function replay(){
  elapsed=0;turn=0;last=0;velocity=0;paused=false;dirty=true;
  held=false;fxEnd=0;audio.restart();labels();reveal();
}
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen();
  }catch{note('Trình duyệt này chưa cho phép toàn màn hình.');}
  labels();reveal();
}
function tap(x,y,big=false){
  magic.burst(x,y,clock,big);fxEnd=clock+1.4;
}
star.onclick=()=>{
  if(magic.flying)return;
  if(letters.hasLetters)letters.show();
  else if(letters.incoming)letters.receive();
  else {tap(starX,starY,true);get('write').click();}
};
get('expand').hidden=!document.fullscreenEnabled;
get('pause').onclick=pause;get('replay').onclick=replay;get('expand').onclick=fullscreen;
document.addEventListener('fullscreenchange',()=>{labels();size();});
document.addEventListener('keydown',event=>{
  if(event.metaKey||event.ctrlKey||event.altKey||event.repeat||magic.flying||document.querySelector('dialog[open]'))return;
  if(event.target.closest('button')&&[' ','Enter'].includes(event.key))return;
  const action={' ':pause,r:replay,m:()=>get('songs').click(),l:()=>get('write').click(),b:()=>get('scenes').click(),f:fullscreen}[event.key.toLowerCase()];
  if(action){event.preventDefault();action();}
  else if(event.key==='Tab')reveal();
  else if(event.key==='ArrowLeft'||event.key==='ArrowRight'){turn+=event.key==='ArrowLeft'?-.14:.14;dirty=true;}
});
document.addEventListener('visibilitychange',()=>{last=0;});
screen.addEventListener('pointerdown',event=>{
  reveal();
  if(event.target.closest('button,aside,.controls')||!event.isPrimary||event.button!==0||magic.flying)return;
  screen.setPointerCapture(event.pointerId);velocity=0;
  drag={offset:turn,x:event.clientX,y:event.clientY,prev:event.clientX,time:clock};
});
screen.addEventListener('pointermove',event=>{
  if(drag&&event.isPrimary){
    const delta=event.clientX-drag.x;
    if(Math.abs(delta)>4){
      velocity=Math.max(-3,Math.min(3,(event.clientX-drag.prev)*.007/scale/Math.max(.016,clock-drag.time)));
      drag.prev=event.clientX;drag.time=clock;
      turn=drag.offset+delta*.008/scale;dirty=true;
    }
  }else reveal();
});
screen.addEventListener('pointerup',e=>{
  if(!drag||!e.isPrimary)return;
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6){
    const x=(e.clientX-cx)/scale,y=(e.clientY-cy)/scale;
    if(Math.abs(x)<35&&Math.abs(y+202)<32&&elapsed>2.56)star.click();
    else if(y>-185&&y<235&&Math.abs(x)<(y>130?209:42+(y+185)*.4))tap(e.clientX,e.clientY,y>146);
  }
  if(clock-drag.time>.13||paused||reduced)velocity=0;
  drag=null;
});
screen.addEventListener('lostpointercapture',()=>{drag=null;});
window.addEventListener('resize',size);
size();labels();requestAnimationFrame(paint);
