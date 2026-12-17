const header = document.querySelector('.header');
const menuButton = document.querySelector('.nav-toggle');
const motionButton = document.querySelector('[data-motion]');

function setMotion(paused) {
  document.body.classList.toggle('motion-paused', paused);
  motionButton.textContent = paused ? 'Wznów ruch' : 'Pauza ruchu';
  motionButton.setAttribute('aria-pressed', String(paused));
  localStorage.setItem('ruch-03-motion-paused', String(paused));
}

if (localStorage.getItem('ruch-03-motion-paused') === 'true') setMotion(true);

menuButton.addEventListener('click', () => {
  const open = header.classList.toggle('nav-open');
  menuButton.setAttribute('aria-expanded', String(open));
});

motionButton.addEventListener('click', () => {
  setMotion(!document.body.classList.contains('motion-paused'));
});

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: .13 });
document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));

/* Add a short coloured curtain when navigating to another atlas page. */
document.querySelectorAll('a[href$=".html"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (link.getAttribute('aria-current') === 'page' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    document.body.classList.add('is-leaving');
    window.setTimeout(() => { window.location.href = link.href; }, 390);
  });
});

window.addEventListener('pageshow', () => document.body.classList.remove('is-leaving'));
