import {mkdirSync,copyFileSync,writeFileSync} from 'node:fs';
import {googleClientId} from './google-config.js';
const client=(process.env.GOOGLE_CLIENT_ID||googleClientId).trim();
if(client&&!/^[0-9]+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(client))throw Error('Invalid Google Web Client ID');
mkdirSync('public',{recursive:true});
for(const file of ['index.html','style.css','Letter-Italic.woff','Letter-Regular.woff','FONT-LICENSE.txt','noel.m4a',
  'main.js','ui.js','youtube.js','letters.js','gift.js','gmail.js','render.js','ornaments.js','tree.js','magic.js','landscape.js']){
  copyFileSync(file,'public/'+file);
}
writeFileSync('public/google-config.js','export const googleClientId='+JSON.stringify(client)+';\n');
