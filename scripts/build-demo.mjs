import {createHash} from 'node:crypto';
import {copyFile,mkdir,readdir,readFile,writeFile} from 'node:fs/promises';
const src=new URL('../',import.meta.url);
const output=new URL('./dist/',src);
const files=['offline.html','style.css','app.mjs','engine.mjs','view.mjs','local.mjs','motion.mjs','sound.mjs','board3d.mjs','vendor/three.module.min.js','vendor/three.core.min.js','vendor/LICENSE','manifest.webmanifest','sw.js','icon-192.png','icon-512.png','art.css','art/bruma.jpg','art/terrain.jpg','art/mar-bruma.jpg','art/cartas.png'];
await mkdir(new URL('art/',output),{recursive:true});
await mkdir(new URL('vendor/',output),{recursive:true});
await Promise.all(files.map(file=>copyFile(new URL(file,src),new URL(file,output))));
const html=await readFile(new URL('index.html',src),'utf8');
await writeFile(new URL('index.html',output),html.replace('<head>','<head><meta name="mercado-demo" content="local">'));
const version=createHash('sha256');
for(const file of [...files,'index.html']){
  const content=await readFile(new URL(file,output));
  version.update(file+'\0'+content.length+'\0').update(content);
}
const workerPath=new URL('sw.js',output);
const worker=await readFile(workerPath,'utf8');
await writeFile(workerPath,worker
  .replace(/const cacheName='mercado-app-[^']+';/,`const cacheName='mercado-app-${version.digest('hex').slice(0,16)}';`)
  .replace('const staticDemo=false;','const staticDemo=true;'));
console.log('Demo estática: '+(await readdir(output)).join(', '));
