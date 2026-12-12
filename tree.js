import {
  COLS, ROWS, sin,cos,PI,TAU,max,min,sqrt,abs,floor,pow,smooth,clamp,randomSource,
  FIR,LEAF,PINE,MINT,SNOW,GOLD,SUN,RED,SCARLET,BLUE,VIOLET,PINK,SILVER,EMERALD,WHITE,BRONZE,
  depth,cells,clearFrame,ink,plot,point,cameraD,pitch,upright,mid,base,focal
} from './render.js';
import { ornaments } from './ornaments.js';
const rand=randomSource(12724);
const signed=()=>rand()*2-1;
const spin=.402;

// A point is attached to a spray of needles rather than placed on a
// uniformly lit cone. Upper branches stay in front of lower branches.
function growFir(){
  const vertices=[];
  const needle=(a,y,r,lum,mat,tilt)=>{
    const nx=sin(a), nz=cos(a);
    vertices.push(r*nx,y,r*nz,lum,mat,sin(a+tilt),cos(a+tilt),rand());
  };
  for(let i=0;i<15500;i++){
    const u=sqrt(rand()),h=2.96-2.747*u;
    const a=TAU*rand(),r=(.025+1.015*u)*(.88+rand()*.1);
    needle(a,h,r,.15+.29*rand(),PINE,signed()*.34);
  }
  for(let layer=0;layer<16;layer++){
    const u=layer/15, top=3.005-u*2.64;
    const length=.137+.178*u;
    const sprays=10+floor(28*u);
    const offset=rand()*TAU;
    for(let s=0;s<sprays;s++){
      const theta=offset+TAU*(s+.28*signed())/sprays;
      const radius=(.092+1.06*u)*(1+.054*signed());
      const low=top-.17+.068*signed();
      const tint=rand(), light=.78+.3*rand(), curvature=.039*signed();
      const count=83+floor(45*u);
      for(let i=0;i<count;i++){
        const t=rand()**.75;
        const lateral=signed()*(.028+.09*u)*(.9-.63*t);
        const reach=radius-length*(1-t)+.021*signed();
        const y=low+length*(1-t)*.87+.023*t*t + .042*signed()*(1.25-.57*t)+curvature;
        const a=theta+lateral/max(.12,reach)+.019*signed();
        const brightness=(.28+.4*rand()+.23*t)*light;
        const c=rand()>.94 ? MINT : tint<.23 ? PINE : tint<.6 ? FIR : LEAF;
        needle(a,y,max(.007,reach),brightness,c,.3*signed()+lateral*4);
      }
    }
  }
  return new Float32Array(vertices);
}
const fir=growFir();
function drawFir(t,c,s){
  if(t<1.18)return;
  const cut=3.12-1.67*(t-1.18);
  for(let n=0;n<fir.length;n+=8){
    const h=fir[n+1];
    if(h<cut) continue;
    const z=fir[n+2]*c-fir[n]*s;
    const x=fir[n]*c+fir[n+2]*s;
    const lx=fir[n+5]*c+fir[n+6]*s;
    const lz=fir[n+6]*c-fir[n+5]*s;
    const shade=max(.03,lz*.67-lx*.64);
    const level=fir[n+3]*(.49+.58*shade+.085*fir[n+7])*min(1,(h-cut)*5.5);
    point(x,h,z,fir[n+4],level);
  }
}

// Intersect each character's camera ray with the snow plane.
const field=[];
for(let j=0;j<ROWS;j++){
  const dy=(j+.5)*5.6-mid;
  const z=(dy-(base-mid))/(dy*upright/cameraD+focal*pitch);
  if(abs(z)>1.73)continue;
  for(let i=0;i<COLS;i++){
    const x=((i+.5)*3.2-288)*(1-z*upright/cameraD)/focal;
    const d=sqrt(x*x+z*z);
    if(d>1.725)continue;
    const edge=clamp((d-.8)/.48);
    const y=(.55+.14*edge)*(.85+.17*rand()+.042*cos(x*39));
    field.push([i+j*COLS,z*upright,d,y,x]);
  }
}
function drawSnowfield(t){
  if(t<2.61)return;
  const q=clamp((t-2.61)/.53);
  const extent=1.725*(1-(1-q)**3);
  for(const [idx,z,d,y,x] of field){
    if(d>extent)continue;
    let shade=y;
    if(t>4.25){
      for(const box of gifts){
        if(t<box.start)continue;
        const xx=box.x-x, zz=box.z-z;
        const dist=xx*xx+zz*zz;
        if(dist<.16) shade*=1-.28*(1-dist/.16);
      }
    }
    depth[idx]=z-.012;
    cells[idx]=ink(SNOW,shade*min(1,.57+(extent-d)*13));
  }
}

// A faceted gold star, with a shallow ridge on each of its ten faces.
function drawStar(t){
  const f=smooth((t-3.49)/.49);
  if(!f)return;
  const yaw=.27*sin(t*1.1), x0=.036*cos(1.09*(t-4)), y0=3.092;
  const pulse=.96+.04*cos(t*4);
  for(let face=0;face<10;face++) {
    const a=TAU*face/10, b=a+TAU/10;
    const r1=(face%2?.101:.248)*f, r2=(face%2?.248:.101)*f;
    const x1=sin(a)*r1, x2=sin(b)*r2, y1=cos(a)*r1, y2=cos(b)*r2;
    const tone=(.84-.075*sin(a+.45)+(face%2?-.08:.015))*pulse;
    for(let m=0;m<=26;m++) {
      const u=m/26;
      for(let n=0;n<=26-m;n++){
        const v=n/26;
        const x=x1*u+x2*v,z=.079*(1-u-v)*f;
        const edge=m+n===26;
        point(x0+x*cos(yaw)+z*sin(yaw),y0+y1*u+y2*v,z*cos(yaw)-x*sin(yaw),
          edge||n===0 ? SUN:GOLD,(edge?.74:tone)*f);
      }
    }
  }
}

// Shaded fronts of small spheres. At the terminal resolution this avoids
// holes between samples, even at the near side of the rotating tree.
function globe(x,y,z,r,mat,light=1,band=false){
  const distance=z*upright+y*pitch;
  const k=1/(1-distance/cameraD);
  const cx=288+focal*k*x, cy=mid+(178.8+focal*(z*pitch-y*upright))*k;
  const size=focal*r*k;
  if(size<.6)return;
  const xa=floor((cx-size)/3.2), xb=floor((cx+size)/3.2);
  const ya=floor((cy-size)/5.6), yb=floor((cy+size)/5.6);
  for(let j=ya;j<=yb;j++){
    const ny=(cy-(j+.5)*5.6)/size;
    for(let i=xa;i<=xb;i++){
      const nx=((i+.5)*3.2-cx)/size;
      const nz2=1-nx*nx-ny*ny;
      if(nz2<0) continue;
      const nz=sqrt(nz2);
      const lit=max(0,.75*nz+.47*ny-.43*nx);
      const spec=pow(max(0,.874*nz+.39*ny-.29*nx),38);
      const intensity=.48+lit*.335+spec*.26;
      const stripe=band && abs(ny+.11-.1*nx)<.17;
      plot(i,j,distance+nz*r,stripe?GOLD:mat,light*(stripe?.85:intensity));
    }
  }
}

// Two helices wind from the tip downwards, with beads along their edges.
function ribbon(t,isGold,c,s){
  const start=isGold?4.92:4.42;
  if(t<=start)return;
  const frac=clamp((t-start)/(isGold?2.32:2.05));
  const total=isGold?1050:920;
  const size=isGold?.020:.032;
  for(let m=0;m<=frac*total;m++){
    const u=m/total,h=2.795-u*2.37;
    const a=TAU*(h-(isGold?2.605:2.46))/(isGold?.62:.794)+spin*(isGold?5.25:6);
    const radius=1.314-.382*h+.009*cos(a*4);
    const x=sin(a)*radius,z=cos(a)*radius;
    const rx=x*c+z*s,rz=z*c-x*s;
    const shy=h+.027*sin(4*a+.37)+.011*sin(8*a+.2);
    const shine=.82+.11*cos(a*4+t*.6);
    const shade=(.81+.19*clamp(rz/radius))*shine*(isGold?1.28:1.04);
    globe(rx,shy,rz,size,isGold?GOLD:RED,shade);
    if(!isGold) {
      point(rx,shy-.036,rz+.002,GOLD,.72*shade);
      point(rx,shy+.025,rz+.008,SCARLET,.95*shade);
    }
    if(m%(isGold?21:25)===0){
      const blink=.82+.17*sin(t*3.7+m*.87);
      globe(rx*1.017,shy-(isGold?.011:.027),rz*1.017,.025,SUN,blink);
    }
  }
}

// Boxes remain in world space when the decorated fir rotates.
const gifts=[
  [25,1.42,.34,.28,.34,.3,RED,5.015],
  [65,1.50,.30,.20,.40,-.4,BLUE,4.255],
  [115,1.44,.38,.30,.30,.5,EMERALD,6.64],
  [155,1.38,.26,.34,.26,.1,VIOLET,5.84],
  [90,1.55,.22,.14,.22,.8,SCARLET,7.405]
].map(([angle,rad,w,h,d,yaw,mat,start])=>{
  const x=rad*cos(angle*PI/180),z=rad*sin(angle*PI/180),cy=cos(yaw),sy=sin(yaw);
  const pts=[];
  function sample(a,b,c,l,ribbon){
    pts.push(a*cy+c*sy,b,c*cy-a*sy,ribbon?GOLD:mat,ribbon?l*1.18:l);
  }
  for(let i=0;i<=36;i++)for(let j=0;j<=36;j++){
    const u=i/36-.5, v=j/36-.5;
    for(let side of [-1,1]){
      sample(u*w,v*h,d*side*.5,.72-.17*sy*side,abs(u*w)<.033);
      sample(side*w*.5,v*h,d*u,.54-.115*side*cy,abs(u*d)<.032);
    }
    sample(w*u,h*.5,d*v,.80,min(abs(u*w),abs(v*d))<.034);
  }
  return {x,z,h,cy,sy,start,pts:new Float32Array(pts)};
});
function drawGifts(t){
  for(const g of gifts){
    if(t<g.start)continue;
    const f=clamp((t-g.start)/.50);
    const sc=1+2.4*(f-1)**3+1.4*(f-1)**2;
    const px=g.x,py=.041+g.h*sc*.5,pz=g.z;
    const values=g.pts;
    for(let n=0;n<values.length;n+=5){
      point(px+sc*values[n],py+sc*values[n+1],pz+sc*values[n+2],values[n+3],values[n+4]*min(1,sc*1.4));
    }
    const bow=smooth((t-g.start-.08)/.23);
    if(!bow)continue;
    for(let i=-1;i<2;i++) {
      const off=i*.051*bow;
      globe(px+off*g.cy,py+sc*g.h*.5+(i?.037:.025)*bow,pz-off*g.sy,
        (i?.049:.036)*bow,i?GOLD:SUN,1.08);
    }
  }
}

function bell(x,y,z,r,b){
  const scale=r/.1;
  for(let stack=0;stack<=22;stack++){
    const u=stack/22;
    const h=y+r*(1.01-u*1.88);
    const radius=r*(.34+.37*sqrt(u)+.29*u**5)*min(1,sqrt(u*9));
    for(let j=0;j<52;j++){
      const a=TAU*j/52;
      const light=.52+.43*max(0,cos(a+.39));
      point(x+radius*sin(a),h,z+radius*cos(a),stack===21?SUN:GOLD,light*b);
    }
  }
  globe(x,y-r*.92,z,.029*scale,BRONZE,b);
}
function decorate(t,rotation){
  for(const [material,a,h,r,size,when] of ornaments){
    if(t<when)continue;
    const angle=a+rotation;
    const nz=cos(angle);
    if(nz<-.88) continue;
    const x=r*sin(angle), z=r*nz;
    const f=clamp((t-when)/.34);
    const sc=1+2.26*(f-1)**3+1.26*(f-1)**2;
    const radius=size*sc;
    const light=(1.065+.065*sin(a+2*t)+.07*nz)*min(1,sc*1.275);
    if(material===BRONZE)bell(x,h,z,radius,light);
    else globe(x,h,z,radius,material,light,material===BLUE);
    globe(x,h+radius*1.01,z,radius*.27,GOLD,1);
    point(x,h+radius*1.35,z,SUN,.60);
  }
}
export function frame(time,turn=0) {
  clearFrame();
  const t=time+1.055;
  const rotation=(t-11)*spin+turn, c=cos(rotation),s=sin(rotation);
  drawSnowfield(t);
  drawFir(t,c,s);
  drawStar(t);
  ribbon(t,false,c,s);
  ribbon(t,true,c,s);
  drawGifts(t);
  decorate(t,rotation);
}
