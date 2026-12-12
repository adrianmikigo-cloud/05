import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { JSDOM } from 'jsdom';

const html=await readFile('public/flow/index.html','utf8');
const script=await readFile('public/flow/app.js','utf8');
async function setup(catalog=[{name:'live.jpg',type:'image',url:'../media/live.jpg',path:'Katalog strony'}]) {
  const dom=new JSDOM(html,{url:'https://example.test/05/onelove-orchestra/flow/',runScripts:'outside-only'});
  const {window:w}=dom;
  w.fetch=async()=>({ok:true,json:async()=>catalog});
  let next=0; const revoked=[];
  w.URL.createObjectURL=()=>`blob:test-${++next}`;
  w.URL.revokeObjectURL=url=>revoked.push(url);
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  w.eval(script);
  await new Promise(resolve=>setTimeout(resolve,0));
  return {w,doc:w.document,revoked};
}

test('catalog, filters, local files, viewer and clearing work together',async()=>{
  const {w,doc,revoked}=await setup();
  assert.equal(doc.querySelector('#total-count').textContent,'1');
  assert.equal(doc.querySelectorAll('.media-card').length,1);
  doc.querySelector('[data-type="audio"]').click();
  assert.equal(doc.querySelector('#empty').hidden,false);
  const input=doc.querySelector('#file-input');
  const files=[new w.File(['a'],'song.mp3',{type:'audio/mpeg',lastModified:10}),new w.File(['b'],'clip.webm',{type:'video/webm',lastModified:20}),new w.File(['c'],'photo.png',{type:'image/png',lastModified:30}),new w.File(['d'],'notes.txt',{type:'text/plain'})];
  Object.defineProperty(input,'files',{configurable:true,value:files});input.dispatchEvent(new w.Event('change'));
  assert.equal(doc.querySelector('#total-count').textContent,'4');
  assert.equal(doc.querySelector('[data-count="audio"]').textContent,'1');
  assert.equal(doc.querySelector('[data-count="video"]').textContent,'1');
  assert.match(doc.querySelector('#source-status').textContent,/Dodano 3, pominięto 1/);
  doc.querySelector('[data-type="audio"]').click();
  assert.equal(doc.querySelectorAll('.media-card').length,1);
  doc.querySelector('.media-thumb').click();
  assert.equal(doc.querySelector('#viewer').open,true);
  assert.equal(doc.querySelector('#viewer-title').textContent,'song.mp3');
  assert.ok(doc.querySelector('#viewer-stage audio[controls]'));
  assert.equal(doc.querySelector('#viewer-download').getAttribute('download'),'song.mp3');
  doc.querySelector('#viewer-close').click();
  assert.equal(doc.querySelector('#viewer-stage').children.length,0);
  doc.querySelector('[data-type="video"]').click();doc.querySelector('.media-thumb').click();
  assert.ok(doc.querySelector('#viewer-stage video[controls]'));
  doc.querySelector('#viewer-close').click();
  doc.querySelector('[data-type="all"]').click();
  doc.querySelector('.media-thumb').click();
  const first=doc.querySelector('#viewer-title').textContent;
  doc.querySelector('#viewer-next').click();
  assert.notEqual(doc.querySelector('#viewer-title').textContent,first);
  doc.querySelector('#viewer-prev').click();assert.equal(doc.querySelector('#viewer-title').textContent,first);
  doc.querySelector('#clear-local').click();
  assert.equal(doc.querySelector('#viewer').open,false);
  assert.equal(doc.querySelector('#total-count').textContent,'1');assert.equal(revoked.length,3);
  const search=doc.querySelector('#search');search.value='not present';search.dispatchEvent(new w.Event('input'));
  assert.equal(doc.querySelector('#empty').hidden,false);
  w.close();
});

test('catalog build recursively indexes supported formats and safe relative URLs',async()=>{
  const root=await mkdtemp(join(tmpdir(),'flow-catalog-'));
  try {
    await mkdir(join(root,'media','galeria'),{recursive:true});await mkdir(join(root,'promos'),{recursive:true});await mkdir(join(root,'flow','media'),{recursive:true});
    await Promise.all([writeFile(join(root,'media','galeria','obraz ą.jpg'),'x'),writeFile(join(root,'media','dzwiek.mp3'),'x'),writeFile(join(root,'promos','film.webm'),'x'),writeFile(join(root,'flow','media','clip.mp4'),'x'),writeFile(join(root,'media','info.txt'),'x')]);
    await promisify(execFile)(process.execPath,[resolve('scripts/flow-catalog.mjs'),root]);
    const data=JSON.parse(await readFile(join(root,'flow','catalog.json'),'utf8'));
    assert.equal(data.length,4);assert.deepEqual(data.map(x=>x.type).sort(),['audio','image','video','video']);
    assert.ok(data.some(x=>x.url==='../media/galeria/obraz%20%C4%85.jpg'));
    assert.ok(data.some(x=>x.url==='../promos/film.webm'));assert.ok(data.some(x=>x.url==='./media/clip.mp4'));
  } finally {await rm(root,{recursive:true,force:true});}
});

test('publishes media from flow including nested and Unicode filenames, without copying scripts',async()=>{
  const root=await mkdtemp(join(tmpdir(),'flow-copy-'));
  try {
    const source=join(root,'source'), dist=join(root,'dist');
    await mkdir(join(source,'album'),{recursive:true});await mkdir(join(dist,'flow'),{recursive:true});
    await Promise.all([
      writeFile(join(source,'album','wideo … 1.mp4'),'video fixture'),
      writeFile(join(source,'obraz.jpg'),'image fixture'),
      writeFile(join(source,'dzwiek.mp3'),'audio fixture'),
      writeFile(join(source,'index.html'),'<script>do not publish</script>'),
      writeFile(join(dist,'flow','index.html'),'the real app'),
    ]);
    await promisify(execFile)(process.execPath,[resolve('scripts/publish-flow-media.mjs'),source,join(dist,'flow','biblioteka')]);
    assert.equal(await readFile(join(dist,'flow','index.html'),'utf8'),'the real app');
    assert.equal(await readFile(join(dist,'flow','biblioteka','album','wideo … 1.mp4'),'utf8'),'video fixture');
    await assert.rejects(readFile(join(dist,'flow','biblioteka','index.html')),{code:'ENOENT'});
    await promisify(execFile)(process.execPath,[resolve('scripts/flow-catalog.mjs'),dist]);
    const data=JSON.parse(await readFile(join(dist,'flow','catalog.json'),'utf8'));
    assert.equal(data.length,3);
    assert.ok(data.some(x=>x.url==='./biblioteka/album/wideo%20%E2%80%A6%201.mp4' && x.type==='video'));
    assert.ok(data.some(x=>x.url==='./biblioteka/dzwiek.mp3' && x.type==='audio'));
    assert.ok(data.some(x=>x.url==='./biblioteka/obraz.jpg' && x.type==='image'));
    // Existing published assets must not be overwritten on collision.
    await assert.rejects(promisify(execFile)(process.execPath,[resolve('scripts/publish-flow-media.mjs'),source,join(dist,'flow','biblioteka')]));
  } finally {await rm(root,{recursive:true,force:true});}
});

test('gallery accepts files published from the flow folder',async()=>{
  const catalog=[{name:'film.mp4',type:'video',url:'./biblioteka/film.mp4',path:'Katalog strony / flow'}];
  const {w,doc}=await setup(catalog);
  assert.equal(doc.querySelector('[data-count="video"]').textContent,'1');
  doc.querySelector('.media-thumb').click();
  assert.equal(doc.querySelector('#viewer-stage video').getAttribute('src'),'./biblioteka/film.mp4');
  assert.equal(doc.querySelector('#viewer-title').textContent,'film.mp4');
  w.close();
});
