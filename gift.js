// Only the encrypted envelope travels in the recipient URL. No mailbox or address book.
export const publicPage=typeof location!=='undefined' && location.hostname==='caythongsurilychee.vercel.app'
  ?'https://caythongsurilychee.vercel.app/':'https://surielias.github.io/caythongsurilychee/';
const utf8=new TextEncoder();
export function simpleName(name){
  return name.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d').replace(/\s+/gu,' ');
}
export function validToken(s){
  return typeof s==='string' && /^[A-Za-z0-9_-]{65,8700}$/.test(s) && s.length%4!==1;
}
async function keyFor(name,salt){
  const simple=simpleName(name);
  if(!simple||name.length>80)throw Error('name');
  const key=await crypto.subtle.importKey('raw',utf8.encode(simple),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},key,
    {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function transform(bytes,stream,limit){
  const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const parts=[];
  let length=0;
  while(true){
    const {done,value}=await reader.read();
    if(done)break;
    length+=value.length;
    if(length>limit){await reader.cancel();throw Error('size');}
    parts.push(value);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
export async function sealLetter(name,body){
  name=name.trim().normalize('NFC');
  body=body.trim().normalize('NFC');
  if(!body||body.length>2000)throw Error('size');
  let data=utf8.encode(JSON.stringify({name,body,date:Date.now()})),version=1;
  if(typeof CompressionStream==='function'){
    const packed=await transform(data,new CompressionStream('deflate'),16000);
    if(packed.length<data.length){version=2;data=packed;}
  }
  const header=crypto.getRandomValues(new Uint8Array(29));
  header[0]=version;
  const key=await keyFor(name,header.slice(1,17));
  const enc=await crypto.subtle.encrypt({name:'AES-GCM',iv:header.slice(17),additionalData:header},key,data);
  const token=btoa(String.fromCharCode(...header,...new Uint8Array(enc)))
    .replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  if(!validToken(token))throw Error('size');
  return token;
}
export async function openLetter(token,name){
  if(!validToken(token))throw Error('link');
  const raw=Uint8Array.from(atob(token.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  if(raw[0]!==1&&raw[0]!==2)throw Error('link');
  const key=await keyFor(name,raw.slice(1,17));
  let bytes=new Uint8Array(await crypto.subtle.decrypt({
    name:'AES-GCM',iv:raw.slice(17,29),additionalData:raw.slice(0,29)
  },key,raw.slice(29)));
  if(raw[0]===2)bytes=await transform(bytes,new DecompressionStream('deflate'),16000);
  const letter=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(typeof letter.body!=='string'||letter.body.length>2000||typeof letter.name!=='string'||
      letter.name.length>80||simpleName(letter.name)!==simpleName(name)||!Number.isFinite(letter.date))throw Error('link');
  return letter;
}
