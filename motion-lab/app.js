const app = document.getElementById('app');
const stage = document.getElementById('stage');
const pointerLight = document.getElementById('pointerLight');
const sidebar = document.getElementById('layoutSidebar');
const menuToggle = document.getElementById('menuToggle');
const sidebarClose = document.getElementById('sidebarClose');
const toggleMotion = document.getElementById('toggleMotion');
const focusStage = document.getElementById('focusStage');
const pulseAll = document.getElementById('pulseAll');
const toast = document.getElementById('toast');
const footerLayout = document.getElementById('footerLayout');
const layoutPath = document.getElementById('layoutPath');
const sidebarStatus = document.getElementById('sidebarStatus');
const stageCaption = document.getElementById('stageCaption');
let toastTimer;

const layouts = {
  floor: { number: '01', label: 'SCENA', caption: 'SCENA / perspektywa i głębia', message: 'Wybrano Scenę: wspólny plan i perspektywa.' },
  orbit: { number: '02', label: 'ORBITA', caption: 'ORBITA / ruch wokół środka', message: 'Wybrano Orbitę: elementy krążą wokół centrum.' },
  grid: { number: '03', label: 'SIATKA', caption: 'SIATKA / struktura modułów', message: 'Wybrano Siatkę: porządek podzielony na moduły.' },
  split: { number: '04', label: 'PODZIAŁ', caption: 'PODZIAŁ / dwa kontrastujące pola', message: 'Wybrano Podział: treść i scena tworzą dwie strefy.' },
  rail: { number: '05', label: 'SZYNA', caption: 'SZYNA / kierunek poziomy', message: 'Wybrano Szynę: elementy układają się w kierunku ruchu.' },
  stack: { number: '06', label: 'WARSTWY', caption: 'WARSTWY / kolejność i głębia', message: 'Wybrano Warstwy: obiekty budują głębię.' },
  signal: { number: '07', label: 'SYGNAŁ', caption: 'SYGNAŁ / impuls i połączenia', message: 'Wybrano Sygnał: widoczne połączenia prowadzą wzrok.' },
  minimal: { number: '08', label: 'MINIMUM', caption: 'MINIMUM / spokojny fokus', message: 'Wybrano Minimum: jeden punkt i dużo oddechu.' },
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2700);
}

function selectLayout(layout, announce = true) {
  if (!layouts[layout]) return;
  app.dataset.layout = layout;
  document.querySelectorAll('[data-layout-choice], [data-layout-card]').forEach((button) => {
    const isActive = button.dataset.layoutChoice === layout || button.dataset.layoutCard === layout;
    button.classList.toggle('active', isActive);
    if (button.hasAttribute('data-layout-choice')) button.setAttribute('aria-pressed', String(isActive));
  });
  const current = layouts[layout];
  footerLayout.textContent = current.number;
  layoutPath.textContent = current.label;
  sidebarStatus.textContent = `Layout ${current.number} aktywny`;
  stageCaption.textContent = current.caption;
  localStorage.setItem('motion-lab-layout', layout);
  if (announce) showToast(current.message);
  closeSidebar();
}

function openSidebar() {
  app.classList.add('sidebar-open');
  menuToggle.setAttribute('aria-expanded', 'true');
}

function closeSidebar() {
  app.classList.remove('sidebar-open');
  menuToggle.setAttribute('aria-expanded', 'false');
}

const savedLayout = localStorage.getItem('motion-lab-layout');
if (savedLayout && layouts[savedLayout]) selectLayout(savedLayout, false);

document.querySelectorAll('[data-layout-choice], [data-layout-card]').forEach((button) => {
  button.addEventListener('click', () => selectLayout(button.dataset.layoutChoice || button.dataset.layoutCard));
});

menuToggle.addEventListener('click', () => {
  if (app.classList.contains('sidebar-open')) closeSidebar();
  else openSidebar();
});
sidebarClose.addEventListener('click', closeSidebar);

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeSidebar();
});

if (window.matchMedia('(pointer: fine)').matches) {
  window.addEventListener('pointermove', (event) => {
    pointerLight.style.transform = `translate(${event.clientX - 170}px, ${event.clientY - 170}px)`;
  }, { passive: true });

  stage.addEventListener('pointermove', (event) => {
    const bounds = stage.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    stage.style.transform = `perspective(1100px) rotateY(${x * 3.5}deg) rotateX(${y * -3.5}deg) translateY(-2px)`;
  });
  stage.addEventListener('pointerleave', () => { stage.style.transform = ''; });
}

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: .13 });
document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));

toggleMotion.addEventListener('click', () => {
  const paused = document.body.classList.toggle('motion-paused');
  toggleMotion.setAttribute('aria-pressed', String(paused));
  toggleMotion.innerHTML = `<span class="control-dot"></span>${paused ? 'Wznów ruch' : 'Pauza ruchu'}`;
  showToast(paused ? 'Animacje zostały zatrzymane.' : 'Animacje zostały wznowione.');
});

function animateStage() {
  stage.animate([
    { filter: 'brightness(1)', transform: 'scale(1)' },
    { filter: 'brightness(1.25)', transform: 'scale(1.012)' },
    { filter: 'brightness(1)', transform: 'scale(1)' },
  ], { duration: 800, easing: 'cubic-bezier(.2,.72,.18,1)' });
}

focusStage.addEventListener('click', () => {
  stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(animateStage, 430);
  showToast('Scena została aktywowana.');
});

pulseAll.addEventListener('click', () => {
  document.querySelectorAll('.effect-list article, .facts > div, .layout-card').forEach((element, index) => {
    setTimeout(() => {
      element.animate([
        { transform: 'translateY(0)', borderColor: 'rgba(215,232,247,.15)' },
        { transform: 'translateY(-5px)', borderColor: 'var(--accent)' },
        { transform: 'translateY(0)', borderColor: 'rgba(215,232,247,.15)' },
      ], { duration: 620, easing: 'cubic-bezier(.2,.72,.18,1)' });
    }, index * 45);
  });
  animateStage();
  showToast('Aktywowano zestaw efektów interfejsu.');
});

const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const element = entry.target;
    const target = Number(element.dataset.counter);
    const start = performance.now();
    const duration = 720;
    const update = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      element.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
    counterObserver.unobserve(element);
  });
}, { threshold: .7 });
document.querySelectorAll('[data-counter]').forEach((counter) => counterObserver.observe(counter));
