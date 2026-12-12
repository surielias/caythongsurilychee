import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
const media={
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.txt':'text/plain; charset=utf-8',
  '.m4a':'audio/mp4','.woff':'font/woff'
};
const assets={};
for(const file of readdirSync('web')){
  const mime=media[extname(file)];
  if(!mime||file.startsWith('.'))throw Error('Unexpected file '+file);
  let bytes=readFileSync('web/'+file);
  if(file==='index.html')bytes=Buffer.from(bytes.toString().replace('<head>','<head>\n  <meta name="sender" content="gmail">'));
  assets['/'+file]=[mime,bytes.toString('base64')];
}
const worker=readFileSync('worker/server.mjs','utf8');
writeFileSync('dist/server/index.js',worker.replace('/* ASSETS */{}',()=>JSON.stringify(assets)));
