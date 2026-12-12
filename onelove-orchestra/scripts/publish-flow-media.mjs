#!/usr/bin/env node
// Copy only multimedia from onelove-orchestra/flow/ into an isolated, public
// subdirectory. Never copy HTML/scripts or overwrite an existing public asset.
import { readdir, mkdir, copyFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { resolve, join, extname } from 'node:path';

const source = resolve(process.argv[2] ?? 'flow');
const destination = resolve(process.argv[3] ?? 'dist/flow/biblioteka');
const supported = new Set(['jpg','jpeg','png','webp','gif','avif','svg','mp4','webm','mov','m4v','ogv','mp3','wav','ogg','opus','m4a','flac','aac']);
let copied = 0;
async function copyMedia(from, to) {
  let entries;
  try { entries = await readdir(from, {withFileTypes:true}); }
  catch (error) { if (error.code === 'ENOENT' && from === source) return; throw error; }
  for (const entry of entries) {
    if (entry.isDirectory()) { await copyMedia(join(from,entry.name),join(to,entry.name)); continue; }
    if (!entry.isFile() || !supported.has(extname(entry.name).slice(1).toLowerCase())) continue;
    await mkdir(to,{recursive:true});
    await copyFile(join(from,entry.name),join(to,entry.name),constants.COPYFILE_EXCL);
    copied++;
  }
}
await copyMedia(source,destination);
console.log(`flow: copied ${copied} multimedia files from ${source}`);
