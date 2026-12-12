import {randomSource,cos,sin,TAU} from './render.js';

export const themes = ['Đêm đen','Cực quang','Trăng xanh','Hoàng hôn','Ánh nến','Ảnh của bạn'];
const skies=[
  ['#000','#000','#000','#000'],
  ['#010612','#042536','#206457','#162444'],
  ['#02071c','#132d59','#5884bd','#afcde4'],
  ['#140d2a','#56254d','#ba5561','#ffb483'],
  ['#11040a','#300a16','#600e22','#902c29']
];
export function cover(c,img,w,h){
  const factor=Math.max(w/img.width,h/img.height);
  const iw=img.width*factor,ih=img.height*factor;
  c.drawImage(img,(w-iw)/2,(h-ih)/2,iw,ih);
}
export function drawScene(canvas,id,photo,thumb=false){
  const w=canvas.width,h=canvas.height;
  const c=canvas.getContext('2d'), rnd=randomSource(24657);
  c.fillStyle='#000';c.fillRect(0,0,w,h);
  if(id===5){
    if(photo)cover(c,photo,w,h);
    else {
      c.fillStyle='#20282d';c.fillRect(0,0,w,h);
      c.fillStyle='#dedbcb';c.font='300 53px Arial';c.textAlign='center';c.fillText('+',w/2,h*.53);
    }
    return;
  }
  if(!id&&!thumb)return;
  const sky=c.createLinearGradient(0,0,0,h*.85);
  skies[id].forEach((v,i)=>sky.addColorStop([0,.49,.84,1][i],v));
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  function halo(x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  if(id===1){
    c.save();c.globalCompositeOperation='lighter';
    for(let j=0;j<3;j++){
      for(let x=0;x<w;x++){
        const t=x/w*7+j*2;
        const y=h*(.33+.105*j+.15*sin(t*.95)+.03*sin(t*3.6)+.016*cos(t*8));
        const top=y-h*(.24+.1*sin(t*3)+.12*rnd());
        const g=c.createLinearGradient(x,top,x-1,y+.07*h);
        g.addColorStop(0,'transparent');g.addColorStop(.71,j===2?'#5651da40':'#28f5ae55');
        g.addColorStop(.815,j===2?'#675ecb33':'#50f0b058');g.addColorStop(1,'transparent');
        c.globalAlpha=(.37+.55*rnd())*(.65+.28*sin(t*1.7)); c.fillStyle=g;c.fillRect(x,top,1,y+.07*h-top);
      }
    }
    c.restore();
  }
  if(id===4){
    for(let i=0;i<125;i++){
      let x=rnd()*w;
      if(Math.abs(x-w*.5)<w*.30&&i%6)x=rnd()<.5?x*.23:w-x*.23;
      const y=rnd()*h,r=(.003+.04*rnd()**2)*h;
      halo(x,y,r*2.5,'#f0843059');
      c.fillStyle='rgba(255,196,108,'+(.04+.18*rnd())+')';
      c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
    }
    halo(w*.5,h*.78,h*.64,'#190611');
  }
  if(id===2||id===3){
    const x=w*(id===2?.805:.16),y=h*(id===2?.19:.57),radius=Math.min(w,h)*(thumb?.073:.048);
    halo(x,y,radius*4.6,id===2?'#cae6ff8a':'#ffe1809a');
    c.fillStyle=id===2?'#e9f4ff':'#ffdb9a';c.beginPath();c.arc(x,y,radius,0,TAU);c.fill();
  }
  for(let n=0;n<(thumb?105:Math.round(w*h/1300));n++){
    const x=rnd()*w,y=rnd()*h*(id?.68:1),r=(thumb?2.5:1.4)*rnd()**2+.3;
    c.fillStyle='rgba(255,246,238,'+(.08+rnd()*.62)+')';
    c.fillRect(x,y,r,r);
    if(n%23===0)halo(x,y,4*r,'#ffeca65a');
  }
  if(!id||id===4)return;
  const shades=[[],['#163547','#112538','#071920','#021015'],['#5371a0','#334d75','#182d4c','#081426'],['#7f3f59','#472543','#241531','#100d20']][id];
  for(let j=0;j<4;j++){
    const line=x=>h*(.7+.082*j+.068*sin(6.3*x/w-1+j*.86)+.034*sin(x/w*12+1+j*2)+.007*cos(x/w*47));
    c.fillStyle=shades[j]; c.beginPath();c.moveTo(0,h);
    for(let x=0;x<w+6;x+=3)c.lineTo(x,line(x)+rnd()*h*.006);
    c.lineTo(w,h);c.fill();
    if(j===0)continue;
    const n=(5-j)*98;
    for(let u=0;u<n;u++){
      const x=rnd()*w, y=line(x)+h*.013;
      const height=(.012+.13*rnd()**2)*(j*.58)*(1+Math.abs(x/w-.5))*h;
      c.beginPath();c.moveTo(x,y-height);
      for(let k=1;k<=9;k++){
        const f=k/9;
        c.lineTo(x+height*f*.18,y-height*(1-f));
        c.lineTo(x+height*f*.105,y-height*(1.095-f));
      }
      c.lineTo(x,y+height*.18);
      for(let k=9;k>0;k--){
        const f=k/9;
        c.lineTo(x-height*f*.18,y-height*(1-f));c.lineTo(x-height*f*.102,y-height*(1.11-f));
      }
      c.fill();
    }
  }
}
