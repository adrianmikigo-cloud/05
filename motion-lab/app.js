const root = document.documentElement;
const cursorGlow = document.getElementById('cursorGlow');
const visual = document.querySelector('.hero-visual');
const toggleMotion = document.getElementById('toggleMotion');
const toast = document.getElementById('toast');
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

if (window.matchMedia('(pointer: fine)').matches) {
  window.addEventListener('pointermove', (event) => {
    cursorGlow.style.transform = `translate(${event.clientX - 180}px, ${event.clientY - 180}px)`;
  }, { passive: true });

  visual.addEventListener('pointermove', (event) => {
    const bounds = visual.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    visual.classList.add('is-tilting');
    visual.style.setProperty('--tilt-x', `${x * 4}deg`);
    visual.style.setProperty('--tilt-y', `${y * -4}deg`);
    visual.style.transform = `perspective(1100px) rotateY(${x * 4}deg) rotateX(${y * -4}deg)`;
  });

  visual.addEventListener('pointerleave', () => {
    visual.classList.remove('is-tilting');
    visual.style.transform = '';
  });
}

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: .14 });

document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));

toggleMotion.addEventListener('click', () => {
  const paused = document.body.classList.toggle('motion-paused');
  toggleMotion.textContent = paused ? 'Wznów ruch' : 'Pauza ruchu';
  toggleMotion.setAttribute('aria-pressed', String(paused));
  showToast(paused ? 'Animacje zostały zatrzymane.' : 'Animacje zostały wznowione.');
});

document.querySelectorAll('.tilt-card').forEach((card) => {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  card.addEventListener('pointermove', (event) => {
    const bounds = card.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    card.style.transform = `perspective(800px) rotateX(${y * -5}deg) rotateY(${x * 5}deg) translateY(-4px)`;
  });
  card.addEventListener('pointerleave', () => { card.style.transform = ''; });
});

const effectMessages = {
  glow: 'Poświata kursora została zaakcentowana.',
  lines: 'Przepływ sygnałów został przyspieszony.',
  type: 'Rytm typografii został wyróżniony.',
  depth: 'Warstwy otrzymały dodatkową głębię.',
};

document.querySelectorAll('[data-effect]').forEach((button) => {
  button.addEventListener('click', () => {
    const card = button.closest('.effect-card');
    card.classList.add('effect-active');
    card.animate([
      { transform: 'translateY(0) scale(1)' },
      { transform: 'translateY(-7px) scale(1.015)' },
      { transform: 'translateY(0) scale(1)' },
    ], { duration: 680, easing: 'cubic-bezier(.2,.72,.18,1)' });
    showToast(effectMessages[button.dataset.effect]);
    setTimeout(() => card.classList.remove('effect-active'), 900);
  });
});

const counters = document.querySelectorAll('[data-counter]');
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const element = entry.target;
    const goal = Number(element.dataset.counter);
    const startedAt = performance.now();
    const duration = 700;
    const tick = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      element.textContent = String(Math.round(goal * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    counterObserver.unobserve(element);
  });
}, { threshold: .7 });
counters.forEach((counter) => counterObserver.observe(counter));
