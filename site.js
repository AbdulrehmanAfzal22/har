const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

if ('IntersectionObserver' in window && !motion.matches) {
  const reveal = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(element => reveal.observe(element));
}

const posts = document.querySelector('#posts');
const controls = document.querySelector('.gallery-controls');
const [previous, next] = controls.querySelectorAll('button');

function updateArrows() {
  const available = posts.scrollWidth - posts.clientWidth;
  controls.hidden = available < 2;
  previous.disabled = posts.scrollLeft < 2;
  next.disabled = posts.scrollLeft >= available - 2;
}

controls.addEventListener('click', event => {
  const button = event.target.closest('[data-slide]');
  if (!button) return;
  const card = posts.firstElementChild;
  const gap = parseFloat(getComputedStyle(posts).columnGap);
  posts.scrollBy({
    left: Number(button.dataset.slide) * (card.getBoundingClientRect().width + gap),
    behavior: motion.matches ? 'instant' : 'smooth'
  });
});
posts.addEventListener('scroll', updateArrows, { passive: true });
window.addEventListener('resize', updateArrows);
updateArrows();

const bakeRows = document.querySelector('#bake-rows');
const motionButton = document.querySelector('.menu-motion');
let motionPaused = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

for (const list of bakeRows.querySelectorAll('.bake-list')) {
  const copy = list.cloneNode(true);
  copy.classList.add('bake-copy');
  copy.setAttribute('aria-hidden', 'true');
  list.after(copy);
}

function updateBakeMotion() {
  const moving = !motion.matches && !motionPaused;
  motionButton.hidden = motion.matches;
  motionButton.textContent = moving ? 'Pause motion' : 'Play motion';
  if (moving) {
    for (const viewport of bakeRows.querySelectorAll('.bake-viewport')) {
      viewport.scrollLeft = 0;
    }
  }
  bakeRows.classList.toggle('is-moving', moving);
}

motionButton.addEventListener('click', () => {
  motionPaused = !motionPaused;
  updateBakeMotion();
});
motion.addEventListener('change', updateBakeMotion);
updateBakeMotion();

const showcaseRun = document.querySelector('.showcase-run');
const showcaseStage = showcaseRun.querySelector('.showcase-stage');
const showcaseProducts = [...showcaseStage.querySelectorAll('.showcase-product')];
const shortViewport = window.matchMedia('(max-height: 720px) and (max-width: 680px), (max-height: 480px)');
const header = document.querySelector('.header');
let activeBake = -1;
let showcaseFrame = 0;

function renderShowcase() {
  showcaseFrame = 0;
  const top = parseFloat(getComputedStyle(showcaseStage).top);
  const travel = showcaseRun.clientHeight - showcaseStage.clientHeight;
  if (travel <= 0) return;

  const progress = Math.max(0, Math.min(1, (top - showcaseRun.getBoundingClientRect().top) / travel));
  const position = progress * (showcaseProducts.length - 1);
  const outgoing = Math.floor(position);
  const phase = Math.max(0, Math.min(1, (position - outgoing - 0.2) / 0.6));
  const blend = phase * phase * (3 - 2 * phase);
  const current = outgoing + (blend >= 0.5 ? 1 : 0);
  const copyOpacity = Math.abs(1 - 2 * blend);
  showcaseStage.style.setProperty('--showcase-progress', progress);
  showcaseStage.style.setProperty('--showcase-copy-opacity', copyOpacity);
  showcaseStage.style.setProperty('--showcase-copy-offset', (1 - copyOpacity) * (current === outgoing ? -14 : 14) + 'px');

  showcaseProducts.forEach((product, index) => {
    const incoming = index === outgoing + 1 && blend > 0;
    const visible = index === outgoing || incoming;
    const edge = incoming ? 108 - blend * 116 : 0;
    const slant = incoming ? Math.sin(blend * Math.PI) * 14 : 0;
    product.style.setProperty('--showcase-opacity', Number(visible));
    product.style.setProperty('--showcase-depth', incoming ? 1 : 0);
    product.style.setProperty('--showcase-reveal-left', edge - slant + '%');
    product.style.setProperty('--showcase-reveal-right', edge + slant + '%');
    product.style.setProperty('--showcase-image-offset', (incoming ? (1 - blend) * 8 : -blend * 8) + 'px');

    if (current !== activeBake) {
      product.inert = index !== current;
      product.setAttribute('aria-hidden', String(index !== current));
    }
  });

  activeBake = current;
}

function queueShowcase() {
  if (showcaseFrame || !showcaseRun.classList.contains('is-enhanced')) return;
  showcaseFrame = requestAnimationFrame(renderShowcase);
}

function configureShowcase() {
  const enabled = !motion.matches && !shortViewport.matches;
  showcaseRun.classList.toggle('is-enhanced', enabled);
  if (enabled) {
    activeBake = -1;
    showcaseRun.style.setProperty('--steps', showcaseProducts.length - 1);
    queueShowcase();
    return;
  }

  if (showcaseFrame) cancelAnimationFrame(showcaseFrame);
  showcaseFrame = 0;
  for (const product of showcaseProducts) {
    product.inert = false;
    product.removeAttribute('aria-hidden');
  }
}

function syncHeaderHeight() {
  const height = Math.ceil(header.getBoundingClientRect().height);
  document.documentElement.style.setProperty('--header-height', height + 'px');
  queueShowcase();
}

syncHeaderHeight();
if ('ResizeObserver' in window) {
  new ResizeObserver(syncHeaderHeight).observe(header);
} else {
  window.addEventListener('resize', syncHeaderHeight);
}

window.addEventListener('scroll', queueShowcase, { passive: true });
window.addEventListener('resize', queueShowcase);
motion.addEventListener('change', configureShowcase);
shortViewport.addEventListener('change', configureShowcase);
configureShowcase();
