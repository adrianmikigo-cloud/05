#!/usr/bin/env node
// Index the published site media and optional flow/media directory. Run after
// Vite has copied public assets and publish-promos has copied promo graphics.
import { readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve, join, extname, relative, sep } from 'node:path';

const root = resolve(process.argv[2] ?? 'dist');
const sources = [
  {dir: join(root, 'media'), url:'../media/', label:'Katalog strony / media'},
  {dir: join(root, 'promos'), url:'../promos/', label:'Katalog strony / promos'},
  {dir: join(root, 'flow', 'media'), url:'./media/', label:'Katalog strony / flow / media'},
  {dir: join(root, 'flow', 'biblioteka'), url:'./biblioteka/', label:'Katalog strony / flow'},
];
const extensions = {jpg:'image',jpeg:'image',png:'image',webp:'image',gif:'image',avif:'image',svg:'image',mp4:'video',webm:'video',mov:'video',m4v:'video',ogv:'video',mp3:'audio',wav:'audio',ogg:'audio',opus:'audio',m4a:'audio',flac:'audio',aac:'audio'};
const entries=[];
async function scan(source, dir=source.dir) {
  let children;
  try { children=await readdir(dir,{withFileTypes:true}); } catch (error) { if(error.code==='ENOENT') return; throw error; }
  children.sort((a,b)=>a.name.localeCompare(b.name,'pl'));
  for (const child of children) {
    const path=join(dir,child.name);
    if(child.isDirectory()) { await scan(source,path); continue; }
    if(!child.isFile()) continue;
    const type=extensions[extname(child.name).slice(1).toLowerCase()];
    if(!type) continue;
    const parts=relative(source.dir,path).split(sep);
    entries.push({name:child.name,type,url:source.url+parts.map(encodeURIComponent).join('/'),path:`${source.label}${parts.length>1 ? ' / '+parts.slice(0,-1).join(' / ') : ''}`});
  }
}
for (const source of sources) await scan(source);
await mkdir(join(root,'flow'),{recursive:true});
await writeFile(join(root,'flow','catalog.json'),JSON.stringify(entries,null,2)+'\n');
console.log(`flow: indexed ${entries.length} multimedia files in ${root}`);
