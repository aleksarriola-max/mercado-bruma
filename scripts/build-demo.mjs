import {copyFile,mkdir,readdir,readFile,writeFile} from 'node:fs/promises';
const src=new URL('../',import.meta.url);
const output=new URL('./dist/',src);
const files=['offline.html','style.css','app.mjs','engine.mjs','view.mjs','local.mjs','motion.mjs','manifest.webmanifest','sw.js','icon-192.png','icon-512.png','art.css','art/bruma.jpg','art/terrain.jpg','art/mar-bruma.jpg'];
await mkdir(new URL('art/',output),{recursive:true});
await Promise.all(files.map(file=>copyFile(new URL(file,src),new URL(file,output))));
const html=await readFile(new URL('index.html',src),'utf8');
await writeFile(new URL('index.html',output),html.replace('<head>','<head><meta name="mercado-demo" content="local">'));
console.log('Demo estática: '+(await readdir(output)).join(', '));
