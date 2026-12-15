const root = document.documentElement;
const preferredMotion = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = document.querySelector('.motion-toggle');
const hero = document.querySelector('.hero');
const canvas = document.querySelector('.network');
const flow = document.querySelector('.flow');
const replay = flow.querySelector('.replay');
const steps = [...flow.querySelectorAll('.flow-list li')];
const canAnimate = typeof flow.animate === 'function';
let paused = false;
let walkthrough = [];
const motionAllowed = () => !paused && !preferredMotion.matches;

function playWalkthrough() {
  walkthrough.forEach((animation) => animation.cancel());
  walkthrough = [];
  if (!motionAllowed() || !canAnimate) return;
  walkthrough = steps.map((step, index) => step.animate([
    { borderColor: '#425780', transform: 'translateX(0)' },
    { borderColor: '#a9f5ff', transform: 'translateX(5px)', boxShadow: '0 0 22px #69deff55' },
    { borderColor: '#425780', transform: 'translateX(0)' },
  ], { duration: 840, delay: index * 490, easing: 'ease-in-out' }));
}
replay.hidden = !canAnimate || preferredMotion.matches;
replay.addEventListener('click', playWalkthrough);

const filters = document.querySelector('.project-filters');
const filterButtons = [...filters.querySelectorAll('button')];
const featured = document.querySelector('.featured');
const cards = [...document.querySelectorAll('.project')];
const result = document.querySelector('#project-count');
filters.hidden = false;
filters.addEventListener('click', ({ target }) => {
  const selected = target.closest('button[data-filter]');
  if (!selected || selected.getAttribute('aria-pressed') === 'true') return;
  const category = selected.dataset.filter;
  for (const button of filterButtons) button.setAttribute('aria-pressed', button === selected);

  featured.hidden = category !== 'all' && category !== 'mlops';
  for (const card of cards) card.hidden = category !== 'all' && card.dataset.category !== category;
  const visible = [featured, ...cards].filter((item) => !item.hidden);
  result.textContent = `${visible.length} projects shown`;
  visible.forEach((card, index) => reveal(card, Math.min(35 * index, 240)));
});

function reveal(element, delay = 0) {
  if (!motionAllowed() || !canAnimate) return;
  element.animate([{ opacity: .25, transform: 'translateY(15px)' }, { opacity: 1, transform: 'none' }],
    { duration: 520, delay, easing: 'cubic-bezier(.18,.72,.2,1)', fill: 'backwards', id: 'reveal' });
}

let heroVisible = true;
if ('IntersectionObserver' in window) {
  const sections = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      reveal(target);
      sections.unobserve(target);
    }
  }, { threshold: .12 });
  document.querySelectorAll('.section-heading, .featured, .project, .experience-grid article, .skills, .footer-inner')
    .forEach((node) => sections.observe(node));

  const scene = new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    syncScene();
  });
  scene.observe(hero);
}

for (const panel of [flow, ...cards]) {
  panel.addEventListener('pointermove', (event) => {
    if (!motionAllowed() || event.pointerType === 'touch') return;
    const rect = panel.getBoundingClientRect();
    panel.style.setProperty('--pointer-x', `${event.clientX - rect.left}px`);
    panel.style.setProperty('--pointer-y', `${event.clientY - rect.top}px`);
  });
}

const ctx = canvas.getContext('2d');
let width = 0;
let height = 0;
let frame = 0;
let particles = [];

function resizeScene() {
  if (!ctx) return;
  const ratio = Math.min(devicePixelRatio || 1, 1.6);
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const count = width < 700 ? 34 : 72;
  particles = Array.from({ length: count }, (_, i) => ({
    radius: 15 + (i * 67 % 305),
    angle: i * 2.39996,
    speed: .11 + (i % 7) * .029,
    size: 1.1 + (i % 4) * .35,
    drift: i % 9,
  }));
  drawScene(0);
}

function drawScene(seconds) {
  if (!ctx || !width || !height) return;
  ctx.clearRect(0, 0, width, height);
  const compact = width < 700;
  const cx = width * (compact ? .78 : .69);
  const cy = height * (compact ? .38 : .45);
  const scale = compact ? .79 : Math.min(1.55, width / 950);
  const bloom = ctx.createRadialGradient(cx, cy, 12, cx, cy, 300 * scale);
  bloom.addColorStop(0, '#8c74ff31');
  bloom.addColorStop(.53, '#68b4ff15');
  bloom.addColorStop(1, '#7b75ff00');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, width, height);

  const points = particles.map((particle) => {
    const angle = particle.angle + seconds * particle.speed;
    const radius = particle.radius * scale;
    return {
      x: cx + Math.cos(angle) * radius * 1.4,
      y: cy + Math.sin(angle) * radius * .72 + Math.sin(seconds * .8 + particle.drift) * 24,
      size: particle.size,
    };
  });
  for (let i = 0; i < points.length; i += 1) {
    const point = points[i];
    for (let j = i + 1; j < Math.min(points.length, i + 13); j += 1) {
      const other = points[j];
      const distance = Math.hypot(point.x - other.x, point.y - other.y);
      if (distance > 105) continue;
      ctx.strokeStyle = `rgba(144,194,255,${.38 * (1 - distance / 105)})`;
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(other.x, other.y);
      ctx.stroke();
    }
    ctx.fillStyle = i % 4 === 0 ? '#ccadffb3' : '#a0e8ff88';
    ctx.beginPath();
    ctx.arc(point.x, point.y, point.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function tick(now) {
  drawScene(now / 1000);
  frame = requestAnimationFrame(tick);
}
function syncScene() {
  const shouldRun = ctx && heroVisible && !document.hidden && motionAllowed();
  if (shouldRun && !frame) frame = requestAnimationFrame(tick);
  if (!shouldRun && frame) {
    cancelAnimationFrame(frame);
    frame = 0;
  }
}
function syncMotion() {
  root.classList.toggle('motion-paused', paused);
  toggle.hidden = preferredMotion.matches;
  toggle.textContent = paused ? 'Resume motion' : 'Pause motion';
  replay.hidden = !canAnimate || !motionAllowed();
  if (!motionAllowed()) {
    walkthrough.forEach((animation) => animation.cancel());
    document.getAnimations().filter((animation) => animation.id === 'reveal').forEach((animation) => animation.cancel());
  }
  syncScene();
}
toggle.addEventListener('click', () => { paused = !paused; syncMotion(); });
preferredMotion.addEventListener('change', syncMotion);
document.addEventListener('visibilitychange', syncScene);
if ('ResizeObserver' in window) new ResizeObserver(resizeScene).observe(hero);
else window.addEventListener('resize', resizeScene);

const progress = document.querySelector('.reading-progress');
function updateProgress() {
  const range = root.scrollHeight - innerHeight;
  progress.style.setProperty('--read', range > 0 ? scrollY / range : 0);
}
window.addEventListener('scroll', updateProgress, { passive: true });
window.addEventListener('resize', updateProgress);
resizeScene();
syncMotion();
updateProgress();
playWalkthrough();
