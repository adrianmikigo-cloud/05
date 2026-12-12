const links = Array.from(document.querySelectorAll('[data-view]'));
const dialog = document.querySelector('.viewer');
const image = dialog.querySelector('.viewer__image');
const title = dialog.querySelector('#viewer-title');
const download = dialog.querySelector('.viewer__download');
let current = 0;
let trigger = null;
function show(index) {
  current = (index + links.length) % links.length;
  const link = links[current];
  image.src = link.querySelector('img').src;
  image.alt = link.querySelector('img').alt;
  title.textContent = link.dataset.title;
  download.href = link.href;
}
links.forEach((link, index) => link.addEventListener('click', (event) => {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || typeof dialog.showModal !== 'function') return;
  event.preventDefault(); trigger = link; show(index); dialog.showModal();
}));
dialog.querySelector('.viewer__close').addEventListener('click', () => dialog.close());
dialog.querySelector('.viewer__prev').addEventListener('click', () => show(current - 1));
dialog.querySelector('.viewer__next').addEventListener('click', () => show(current + 1));
dialog.addEventListener('close', () => { if (trigger) trigger.focus(); });
dialog.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') { event.preventDefault(); show(current - 1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); show(current + 1); }
});
