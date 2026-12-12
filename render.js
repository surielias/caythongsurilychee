// Dimensions of the original character plane. Geometry is projected in
// 576 by 537.6 units, with one character for each 3.2 by 5.6 cell.
export const COLS = 180, ROWS = 96;
const count = COLS * ROWS;
export const { sin,cos,PI,max,min,sqrt,abs,floor,pow } = Math;
export const TAU = PI * 2;
export const clamp = x => x<0 ? 0 : x>1 ? 1 : x;
export function smooth(x) { x=clamp(x); return x*x*(3-2*x); }
export function randomSource(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export const FIR=0, LEAF=1, PINE=2, MINT=3, SNOW=4, GOLD=5, SUN=6,
  RED=7, SCARLET=8, BLUE=9, VIOLET=10, PINK=11, SILVER=12,
  EMERALD=13, WHITE=14, BRONZE=15;
const colors=[
  [53,224,102],[93,248,118],[23,185,92],[124,252,183],
  [176,215,235],[255,169,41],[255,213,105],
  [255,56,47],[254,79,55],[40,125,255],[139,79,251],[255,137,190],
  [204,240,248],[22,170,89],[252,255,255],[229,123,27]
];
const ramps=[
  ' .:i+f%0#@@',' .:+tf%08@@',' .:i+x00#@@',' .:!*/xO%@@',
  ' .-+oO8#@@@',' .-/+x%8#@@',' .-+%#8@@@@',
  ' .-+xo8%#@@',' .-!*x80#@@',' .-+*oO%#@@',' .:*+oO08@@',' .:+*o08#@@',
  ' .-+=o8%#@@',' .-+ioO0#@@',' .-+*o8%#@@',' .-/*xX%#@@'
];
const levels=32;
const palette=[], chars=[];
for (let i=0;i<colors.length;i++) {
  for(let j=0;j<levels;j++) {
    const t=j/(levels-1), f=Math.min(1,.28+1.05*t);
    const white=clamp((t-.76)*3.9);
    palette.push(colors[i].map(c=>Math.min(255,Math.round(c*f+(255-c)*white*white*.80))));
    chars.push(ramps[i][j===0?0:Math.min(10,Math.floor(1+t*11.7))]);
  }
}
export const depth=new Float32Array(count);
export const cells=new Uint16Array(count);
export function clearFrame(){
  depth.fill(-20);
  cells.fill(0);
}
export function ink(mat,lum){
  return mat*levels+max(1,min(levels-1,lum*31+0.5|0));
}
export function plot(i,j,z,mat,lum){
  if(i<0||i>=COLS||j<0||j>=ROWS) return;
  const k=i+j*COLS;
  if(z>=depth[k]) {
    depth[k]=z;
    cells[k]=ink(mat,lum);
  }
}
// The camera looks slightly down on the tree. Store eye-space depth
// per character so ornaments and boughs can occlude one another.
export const cameraD=6.82, pitch=.065, upright=sqrt(1-pitch*pitch), focal=114.4;
export const mid=268.8, base=447.6;
export function point(x,y,z,mat,lum){
  const d=z*upright+y*pitch;
  const k=1/(1-d/cameraD);
  const col=floor(90+35.75*x*k);
  const row=floor(48+(178.8+focal*(pitch*z-upright*y))*k/5.6);
  const i=col+row*COLS;
  if(d>depth[i] && row>=0 && row<ROWS && col>=0 && col<COLS){
    depth[i]=d;
    cells[i]=ink(mat,lum);
  }
}

// Make a tiny type atlas once. Each frame can then use the same glyphs
// with no per-character font measurement or DOM writes.
export function makeDisplay(scene,light) {
  const w=(window.devicePixelRatio*innerHeight>1500&&window.devicePixelRatio*innerWidth>1250)?12:8;
  const h=w*1.75;
  const ctx=scene.getContext('2d',{alpha:true});
  const glow=light.getContext('2d',{alpha:true});
  scene.width=COLS*w;scene.height=ROWS*h;
  light.width=COLS;light.height=ROWS;
  const radiance=glow.createImageData(COLS,ROWS), data=radiance.data;
  const atlas=document.createElement('canvas');
  atlas.width=levels*w;
  atlas.height=colors.length*h;
  const ac=atlas.getContext('2d');
  // Mask the sky between strokes, while keeping the character grid crisp.
  ac.fillStyle='rgba(0,3,4,.66)';
  ac.fillRect(0,0,atlas.width,atlas.height);
  ac.textAlign='center';ac.textBaseline='middle';
  palette.forEach(([r,g,b],i)=>{
    ac.font=((i%levels)>=15?'bold ':'')+Math.round(h*.975)+'px "DejaVu Sans Mono",Consolas,"Liberation Mono",monospace';
    ac.fillStyle='rgb('+r+','+g+','+b+')';
    ac.fillText(chars[i],(i%levels+.5)*w,((i/levels|0)+.5)*h+.4,w);
  });
  return () => {
    ctx.clearRect(0,0,scene.width,scene.height);
    data.fill(0);
    for(let n=0;n<count;n++){
      const v=cells[n];
      if(!v) continue;
      const j=v%levels,k=(v/levels)|0, y=n/COLS|0, x=n-y*COLS;
      ctx.drawImage(atlas,j*w,k*h,w,h,x*w,y*h,w,h);
      const p=palette[v],m=n<<2;
      data[m]=p[0];data[m+1]=p[1];data[m+2]=p[2];
      data[m+3]=j*(k===SNOW ? 4.3 : k<4 ? 5.3 : 8.6);
    }
    glow.putImageData(radiance,0,0);
  };
}
