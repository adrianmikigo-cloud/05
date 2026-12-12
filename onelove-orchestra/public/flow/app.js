(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const gallery = $('#gallery');
  const viewer = $('#viewer');
  const stage = $('#viewer-stage');
  const folderInput = $('#folder-input');
  const fileInput = $('#file-input');
  const dropzone = $('#dropzone');
  const clearButton = $('#clear-local');
  const sourceStatus = $('#source-status');
  const titles = { all: 'WSZYSTKIE MEDIA', image: 'OBRAZY', video: 'WIDEO', audio: 'AUDIO' };
  const labels = { image: 'OBRAZ', video: 'WIDEO', audio: 'AUDIO' };
  const extTypes = { jpg: 'image', jpeg: 'image', png: 'image', gif: 'image', webp: 'image', avif: 'image', svg: 'image', mp4: 'video', webm: 'video', mov: 'video', m4v: 'video', ogv: 'video', mp3: 'audio', wav: 'audio', ogg: 'audio', opus: 'audio', m4a: 'audio', flac: 'audio', aac: 'audio' };
  let all = [];
  let visible = [];
  let category = 'all';
  let current = -1;
  let opener = null;
  let catalogMessage = 'Katalog strony: ładowanie…';
  let lastNotice = '';

  function kind(file) {
    const prefix = (file.type || '').split('/')[0];
    return ['image', 'video', 'audio'].includes(prefix) ? prefix : extTypes[file.name.split('.').pop().toLowerCase()];
  }
  function cleanName(name) { return name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '); }
  function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }
  function refreshStatus() {
    const local = all.filter(item => item.local).length;
    sourceStatus.textContent = `${catalogMessage}${local ? ` · Twoje pliki: ${local}` : ''}${lastNotice ? ` · ${lastNotice}` : ''}`;
    clearButton.hidden = !local;
  }
  function getVisible() {
    const query = $('#search').value.trim().toLocaleLowerCase('pl');
    const sort = $('#sort').value;
    return all.filter(item => (category === 'all' || item.type === category) && (!query || `${item.name} ${item.path}`.toLocaleLowerCase('pl').includes(query)))
      .sort((a,b) => sort === 'name' ? a.name.localeCompare(b.name, 'pl', {numeric:true}) : ((sort === 'newest' ? -1 : 1) * ((a.modified || 0) - (b.modified || 0))) || a.name.localeCompare(b.name, 'pl', {numeric:true}));
  }
  function render() {
    const counts = {all:all.length, image:0, video:0, audio:0};
    for (const item of all) counts[item.type]++;
    Object.entries(counts).forEach(([type,n]) => { const node = document.querySelector(`[data-count="${type}"]`); if (node) node.textContent = n; });
    $('#total-count').textContent = all.length;
    visible = getVisible();
    $('#results-title').firstChild.textContent = `${titles[category]} `;
    $('#result-count').textContent = visible.length;
    gallery.replaceChildren();
    visible.forEach((item,index) => {
      const card = element('article', 'media-card');
      const thumb = element('button', 'media-thumb');
      thumb.type = 'button';
      thumb.setAttribute('aria-label', `Otwórz ${labels[item.type].toLowerCase()}: ${item.name}`);
      if (item.type === 'image') {
        const image = element('img'); image.src = item.url; image.alt = ''; image.loading = 'lazy'; image.decoding = 'async'; thumb.append(image);
      } else if (item.type === 'video') {
        const video = element('video'); video.src = item.url; video.preload = 'metadata'; video.muted = true; video.playsInline = true; video.setAttribute('aria-hidden','true'); thumb.append(video);
        thumb.append(element('span','thumb-play','▶'));
      } else {
        const art = element('div','audio-art'); art.setAttribute('aria-hidden','true');
        [25,42,65,38,75,56,88,45,70,34,60,29,48,33].forEach(n => { const bar=element('i'); bar.style.setProperty('--h',`${n}%`); art.append(bar); });
        thumb.append(art,element('span','thumb-play','♫'));
      }
      thumb.append(element('span','thumb-tag',labels[item.type]));
      thumb.addEventListener('click', () => openViewer(index,thumb));
      const meta = element('div','media-meta'); const detail = element('div');
      const name = element('p','media-name',cleanName(item.name)); name.title = item.name;
      const path = element('p','media-path',item.path || (item.local ? 'Twoje pliki' : 'Katalog strony')); path.title = item.path;
      detail.append(name,path); meta.append(detail,element('span','media-action','↗')); card.append(thumb,meta); gallery.append(card);
    });
    $('#empty').hidden = visible.length > 0;
    $('#empty-text').textContent = all.length ? 'Nie znaleziono pasujących plików. Zmień wyszukiwanie lub wybierz inny filtr.' : 'Dodaj pliki z urządzenia, aby rozpocząć przeglądanie.';
    refreshStatus();
  }
  function setCategory(type) {
    category = type;
    document.querySelectorAll('[data-type]').forEach(btn => { const active=btn.dataset.type===type; btn.classList.toggle('active',active); btn.setAttribute('aria-pressed',String(active)); });
    document.querySelectorAll('[data-mobile-type]').forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.mobileType===type)));
    render();
  }
  function renderViewer() {
    if (!visible.length) return;
    current = (current + visible.length) % visible.length;
    const item = visible[current];
    // Removing old players stops playback when navigating.
    stage.replaceChildren();
    if (item.type === 'image') {
      const img=element('img'); img.src=item.url; img.alt=item.name; stage.append(img);
    } else if (item.type === 'video') {
      const video=element('video'); video.src=item.url; video.controls=true; video.playsInline=true; video.preload='metadata'; stage.append(video);
    } else {
      const art=element('div','viewer-audio'); const symbol=element('span','viewer-audio-symbol','♫'); symbol.setAttribute('aria-hidden','true');
      const audio=element('audio'); audio.src=item.url; audio.controls=true; audio.preload='metadata'; art.append(symbol,audio); stage.append(art);
    }
    $('#viewer-title').textContent = item.name;
    $('#viewer-counter').textContent = `${String(current+1).padStart(2,'0')} / ${String(visible.length).padStart(2,'0')} · ${labels[item.type]}`;
    $('#viewer-path').textContent = item.path || (item.local ? 'Twoje pliki' : 'Katalog strony');
    const dl=$('#viewer-download'); dl.href=item.url; dl.download=item.name; dl.setAttribute('aria-label', `Pobierz ${item.name}`);
  }
  function openViewer(index,button) {
    current=index; opener=button; renderViewer();
    if (typeof viewer.showModal === 'function') { viewer.showModal(); $('#viewer-close').focus(); }
    else { window.open(visible[index].url, '_blank', 'noopener'); }
  }
  $('#viewer-close').addEventListener('click',() => viewer.close());
  viewer.addEventListener('close',() => { stage.replaceChildren(); if (opener && opener.isConnected) opener.focus(); });
  viewer.addEventListener('click',event => { if(event.target===viewer) viewer.close(); });
  $('#viewer-prev').addEventListener('click',() => {current--;renderViewer();});
  $('#viewer-next').addEventListener('click',() => {current++;renderViewer();});
  viewer.addEventListener('keydown',event => {
    // Let native audio/video controls use their own arrow keys.
    if (event.target.matches('audio, video')) return;
    if(event.key==='ArrowLeft'){event.preventDefault();current--;renderViewer();}
    if(event.key==='ArrowRight'){event.preventDefault();current++;renderViewer();}
  });
  document.querySelectorAll('[data-type]').forEach(btn => btn.addEventListener('click',() => setCategory(btn.dataset.type)));
  document.querySelectorAll('[data-mobile-type]').forEach(btn => btn.addEventListener('click',() => setCategory(btn.dataset.mobileType)));
  $('#search').addEventListener('input',render);
  $('#sort').addEventListener('change',render);
  document.querySelectorAll('.choose-folder').forEach(btn => btn.addEventListener('click',() => {
    if ('webkitdirectory' in folderInput) folderInput.click(); else fileInput.click();
  }));
  document.querySelectorAll('.choose-files').forEach(btn => btn.addEventListener('click',() => fileInput.click()));
  function addFiles(list) {
    let added=0, skipped=0;
    const seen=new Set(all.filter(x=>x.local).map(x=>x.key));
    for (const entry of list) {
      const file = entry.file || entry;
      const path = entry.path || file.webkitRelativePath || file.name;
      const type = kind(file);
      const key = `${path}\0${file.size}\0${file.lastModified}`;
      if(!type || seen.has(key)){skipped++;continue;}
      seen.add(key); added++;
      all.push({name:file.name,path,type,url:URL.createObjectURL(file),modified:file.lastModified,local:true,key});
    }
    lastNotice = added ? `Dodano ${added}${skipped ? `, pominięto ${skipped}` : ''}` : (skipped ? 'Brak nowych obsługiwanych plików' : 'Nie wybrano plików');
    if(added) { category='all'; $('#search').value=''; setCategory('all'); } else render();
  }
  folderInput.addEventListener('change',() => {addFiles(Array.from(folderInput.files));folderInput.value='';});
  fileInput.addEventListener('change',() => {addFiles(Array.from(fileInput.files));fileInput.value='';});
  clearButton.addEventListener('click',() => {
    if(viewer.open) viewer.close();
    all.filter(item=>item.local).forEach(item=>URL.revokeObjectURL(item.url));
    all=all.filter(item=>!item.local);lastNotice='Usunięto lokalne pliki z widoku';render();
  });
  let dragDepth=0;
  dropzone.addEventListener('dragenter',event => {event.preventDefault();dragDepth++;dropzone.classList.add('dragging');});
  dropzone.addEventListener('dragover',event => {event.preventDefault();event.dataTransfer.dropEffect='copy';});
  dropzone.addEventListener('dragleave',event => {event.preventDefault();dragDepth=Math.max(0,dragDepth-1);if(!dragDepth)dropzone.classList.remove('dragging');});
  async function walk(entry, prefix='') {
    if (entry.isFile) return new Promise(resolve => entry.file(file => resolve([{file,path:prefix+file.name}]), () => resolve([])));
    if (!entry.isDirectory) return [];
    const reader=entry.createReader(); const result=[];
    while(true) {
      const batch=await new Promise(resolve => reader.readEntries(resolve,()=>resolve([])));
      if(!batch.length) break;
      for(const child of batch) result.push(...await walk(child,`${prefix}${entry.name}/`));
    }
    return result;
  }
  dropzone.addEventListener('drop',async event => {
    event.preventDefault();dragDepth=0;dropzone.classList.remove('dragging');
    // Copy File/Entry references synchronously: dataTransfer is cleared after the event.
    const files=Array.from(event.dataTransfer.files);
    const entries=Array.from(event.dataTransfer.items || []).map(item => item.webkitGetAsEntry?.()).filter(Boolean);
    try { addFiles(entries.length ? (await Promise.all(entries.map(entry=>walk(entry)))).flat() : files); }
    catch { lastNotice='Nie udało się odczytać folderu. Wybierz pliki ręcznie.'; render(); }
  });
  async function loadCatalog() {
    try {
      const response=await fetch('./catalog.json', { cache: 'no-store' }); if(!response.ok) throw new Error('Brak katalogu');
      const data=await response.json(); if(!Array.isArray(data)) throw new Error('Nieprawidłowy katalog');
      const items=data.filter(x=>x && ['image','video','audio'].includes(x.type) && typeof x.name==='string' && typeof x.url==='string' && (x.url.startsWith('../media/') || x.url.startsWith('../promos/') || x.url.startsWith('./media/') || x.url.startsWith('./biblioteka/')))
        .map(x=>({name:x.name,path:typeof x.path==='string'?x.path:'Katalog strony',type:x.type,url:x.url,modified:Number(x.modified)||0,local:false}));
      all.push(...items); catalogMessage=`Katalog strony: ${items.length}`;
    } catch {catalogMessage='Katalog strony niedostępny — możesz dodać własne pliki';}
    render();
  }
  render();loadCatalog();
})();
