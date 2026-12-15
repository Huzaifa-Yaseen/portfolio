const filters = document.querySelector('.project-filters');
const filterButtons = [...filters.querySelectorAll('button')];
const featured = document.querySelector('.featured');
const cards = [...document.querySelectorAll('.project')];
const result = document.querySelector('#project-count');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

filters.hidden = false;
filters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-filter]');
  if (!button) return;

  const category = button.dataset.filter;
  filterButtons.forEach((item) => item.setAttribute('aria-pressed', item === button));
  featured.hidden = category !== 'all' && category !== 'mlops';
  let visible = featured.hidden ? 0 : 1;

  for (const card of cards) {
    const matches = category === 'all' || card.dataset.category === category;
    card.hidden = !matches;
    if (matches) visible += 1;
  }

  result.textContent = `${visible} projects shown`;
});

const flow = document.querySelector('.flow');
const replay = flow.querySelector('.replay');
if (typeof flow.animate === 'function') {
  const stages = [...flow.querySelectorAll('.flow-list li')];
  let active = [];

  replay.hidden = false;
  function playWalkthrough() {
    active.forEach((animation) => animation.cancel());
    active = [];
    if (motion.matches) return;
    active = stages.map((stage, index) => stage.animate([
      { borderColor: '#456454', transform: 'translateX(0)' },
      { borderColor: '#dcef9f', transform: 'translateX(5px)' },
      { borderColor: '#456454', transform: 'translateX(0)' },
    ], { duration: 720, delay: index * 460, easing: 'ease-in-out' }));
  }

  replay.addEventListener('click', playWalkthrough);
  playWalkthrough();
}

if ('IntersectionObserver' in window && !motion.matches) {
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      reveal.unobserve(entry.target);
    }
  }, { threshold: 0.14 });

  document.querySelectorAll('.section-heading, .experience-grid, .skills').forEach((item) => {
    reveal.observe(item);
  });
}
