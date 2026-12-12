import {randomSource, TAU, clamp, smooth, sin, cos, min, max, PI} from './render.js';

const rnd=randomSource(157);
const sparks=Array.from({length:540},(_,i)=>{
  const u=rnd()-.5,v=rnd()-.5;
  return {u,v,delay:.66+(v+.5)*.49+rnd()*.3,duration:1.25+rnd()*.65,
    amplitude:(rnd()-.5)*.31,ang:TAU*rnd(),radius:.56+rnd()**2*2.25,warm:i%4};
});
function polygon(c,fill,...pts){
  c.fillStyle=fill;c.beginPath();c.moveTo(pts[0],pts[1]);
  for(let k=2;k<pts.length;k+=2)c.lineTo(pts[k],pts[k+1]);
  c.closePath();c.fill();
}
function envelope(c,x,y,w,t){
  const intro=smooth(t/.46);
  c.save();c.translate(x,y);c.rotate((intro-1)*.15-.05*sin(t*2.5));
  c.scale(w/180,w/180);
  c.globalAlpha=clamp((1.28-t)*2.15)*min(1,.63+intro);
  c.beginPath();const dissolve=-123+max(0,t-.61)*269;
  c.rect(-96,dissolve,192,177);c.clip();
  c.shadowColor='#ffc45860';c.shadowBlur=27;
  c.fillStyle='#dbba89';c.fillRect(-90,-54,180,108);c.shadowBlur=0;
  const fold=smooth((t-.14)/.53);
  if(fold<.68){
    c.fillStyle='#fff7df';c.fillRect(-80,-92+fold*69,160,92);
    c.fillStyle='#a9a48d';
    for(let k=0;k<3;k++)c.fillRect(-63,-75+k*11+fold*69,107-k*15,1);
  }
  polygon(c,'#f2dfba',-90,-54,2,10,-90,54);
  polygon(c,'#f4e5c7',90,-54,-2,10,90,54);
  polygon(c,'#fff2d7',-90,54,0,-9,90,54);
  const flap=-54-65*cos(fold*PI);
  if(fold>.45){
    c.shadowColor='#673e2827';c.shadowOffsetY=2;
    polygon(c,'#f9eac9',-90,-54,0,flap,90,-54);
    c.shadowOffsetY=0;
  }
  if(fold>.8){
    c.fillStyle='#a5392d';c.beginPath();c.arc(0,8,12*smooth((fold-.8)*5),0,TAU);c.fill();
    c.fillStyle='#ffcc80';c.font='16px Georgia';c.textAlign='center';c.fillText('✦',0,13);
  }
  c.restore();
}

function glow(c,x,y,r,alpha,bright=false){
  if(r<.01||alpha<=0)return;
  const a=c.createRadialGradient(x,y,0,x,y,r);
  a.addColorStop(0,bright?'#ffffec':'#ffe6a4');a.addColorStop(.18,'#ffdf82c2');
  a.addColorStop(.48,'#ffa62344');a.addColorStop(1,'#ff880000');
  c.fillStyle=a;c.globalAlpha=clamp(alpha);c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1;
}
function glint(c,x,y,r,time,alpha){
  if(alpha<.01)return;
  c.save();c.translate(x,y);c.rotate(time*.12);c.globalAlpha=alpha;
  for(let i=0;i<8;i++){
    const d=r*(i%2?.52:1);
    const g=c.createLinearGradient(0,0,0,d);
    g.addColorStop(0,'#fffcce');g.addColorStop(1,'#ffce6400');
    polygon(c,g,-d*.042,0,0,d,d*.042,0);c.rotate(PI/4);
  }
  c.restore();
}
export function lightShow(canvas,reduced,onFinish){
  const c=canvas.getContext('2d');
  let flight=null, bursts=[],litAt=-100;
  let width,height,ratio;
  function resize(w,h){
    width=w;height=h;ratio=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);c.setTransform(ratio,0,0,ratio,0,0);
  }
  function burst(x,y,now,large=false){
    const particles=Array.from({length:large?102:30},()=>{
      const a=rnd()*TAU,speed=(.25+.87*rnd())*(large?191:77);
      return {vx:sin(a)*speed,vy:cos(a)*speed,r:rnd()*2+.5,life:rnd()*.58+.43};
    });
    bursts.push({x,y,particles,t0:now,big:large});
    if(bursts.length>12)bursts.shift();
  }
  function send(now){
    flight={start:now,hit:false};
  }
  function draw(now,x,y,centerX,centerY,scale,lit){
    c.clearRect(0,0,width,height);
    if(flight){
      const t=now-flight.start;
      const paper=Math.min(230,width*.47,height*.33);
      const startY=centerY+min(60,height*.07);
      const w=paper*(1.25-.25*smooth(t/.4));
      const py=startY+40*(1-smooth(t/.45));
      if(!reduced){
        envelope(c,centerX,py,w,t);
        c.globalCompositeOperation='lighter';
        const range=Math.max(88,startY-y);
        for(const p of sparks){
          const u=(t-p.delay)/p.duration;
          if(u<0||u>=1)continue;
          const l=smooth(u), sinU=sin(u*PI);
          const trail=sinU*(1-l*.7);
          const wiggle=sin(PI*2*u-.3)*range*.22+sin(p.ang+t*5)*range*.045;
          const px=centerX+(x-centerX)*l+p.u*w*(1-l)**2+trail*(wiggle+p.amplitude*range);
          const sy=startY+(y-startY)*l+p.v*w*.6*(1-l)**2+sin(PI*3*u+p.ang)*trail*17;
          const intensity=clamp(u*10)*(.72+.28*cos(11*t+p.ang));
          if(p.radius>1.35)glow(c,px,sy,p.radius*4,.37*intensity);
          c.globalAlpha=intensity;c.fillStyle=p.warm?'#ffd475':'#ffffe8';
          c.beginPath();c.arc(px,sy,p.radius*(1-l*.45),0,TAU);c.fill();
        }
        c.globalAlpha=1;
        glow(c,x,y,108*scale,clamp(t-1.62)*clamp(3.8-t),true);
        c.globalCompositeOperation='source-over';
      }
      if(t>=(reduced?.1:2.78)&&!flight.hit){
        flight.hit=true;litAt=now;burst(x,y,now,true);
      }
      if(t>(reduced?.53:4.16)){flight=null;onFinish();}
    }
    c.globalCompositeOperation='lighter';
    const s=now-litAt, power=max(0,1-s/2.4)**2;
    if(lit||power>0){
      const wave=reduced?.5:sin(now*2.9);
      glow(c,x,y,(61+wave*7+power*58)*scale,.58+.10*wave+power*.6,true);
      glow(c,x,y,(27+power*13)*scale,.74+power,true);
      glint(c,x,y,(52+power*101)*scale,now,.44+power*.56);
      if(!reduced&&s>0&&s<1.35){
        c.strokeStyle='rgba(255,222,149,'+(.65*(1-s/1.35)**2)+')';c.lineWidth=1.6;
        c.beginPath();c.arc(x,y,(26+145*(1-(1-s/1.35)**2))*scale,0,TAU);c.stroke();
      }
    }
    bursts=bursts.filter(b=>now-b.t0<1.2);
    for(const b of bursts){
      const t=now-b.t0;
      glow(c,b.x,b.y,(b.big?111:35)*scale,1.25-t*2.1,true);
      if(reduced)continue;
      for(const p of b.particles){
        if(t>p.life)continue;
        const travel=(1-Math.exp(-t*2.4))*.49*scale;
        const px=b.x+p.vx*travel, py=b.y+p.vy*travel+t*t*51*scale;
        const a=1-t/p.life;
        if(p.r>1.4)glow(c,px,py,p.r*3.5,a*.6);
        c.fillStyle='rgba(255,224,138,'+a+')';
        c.fillRect(px,py,p.r,p.r);
      }
    }
    c.globalCompositeOperation='source-over';
  }
  return {send,burst,resize,draw,get flying(){return Boolean(flight)}};
}
