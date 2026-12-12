(() => {
  const viewer = document.querySelector('.viewer');
  const cards = Array.from(document.querySelectorAll('.gallery .card'));
  if (!viewer || !viewer.showModal || !cards.length) return;

  const image = viewer.querySelector('.viewer-image');
  const title = viewer.querySelector('#viewer-title');
  const counter = viewer.querySelector('.viewer-counter');
  const download = viewer.querySelector('.viewer-download');
  const previous = viewer.querySelector('.viewer-prev');
  const next = viewer.querySelector('.viewer-next');
  const close = viewer.querySelector('.viewer-close');
  let current = 0;
  let opener;

  function show(index) {
    current = (index + cards.length) % cards.length;
    const card = cards[current];
    const link = card.querySelector('.card-image');
    const thumbnail = link.querySelector('img');
    image.src = link.href;
    image.alt = thumbnail.alt;
    title.textContent = card.querySelector('h3').textContent;
    counter.textContent = `${String(current + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
    download.href = link.href;
    download.setAttribute('aria-label', `Pobierz grafikę ${title.textContent}`);
  }

  cards.forEach((card, index) => {
    card.querySelector('.card-image').addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = event.currentTarget;
      show(index);
      viewer.showModal();
      close.focus();
    });
  });
  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => opener?.focus());
  viewer.addEventListener('click', (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); show(current - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); show(current + 1); }
  });
})();
