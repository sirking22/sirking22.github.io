// Navigation active state
const navLinks = [...document.querySelectorAll('.nav a')];
const sections = [...document.querySelectorAll('main > section')];

const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (e.isIntersecting) {
      navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    }
  }
}, { rootMargin: '-35% 0px -55% 0px' });
sections.forEach(s => io.observe(s));

// Compare tabs (03)
const tabs = [...document.querySelectorAll('.seg-tab')];
const panels = [...document.querySelectorAll('.pair-panel')];
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const id = tab.dataset.pair;
    tabs.forEach(t => t.setAttribute('aria-selected', String(t === tab)));
    panels.forEach(p => { p.hidden = p.dataset.pair !== id; });
  });
});

// Tap / click / keyboard toggle for objection quotes (04)
const objCards = [...document.querySelectorAll('.obj-card')];
function toggleCard(card) {
  const wasOpen = card.classList.contains('open');
  objCards.forEach(c => { c.classList.remove('open'); c.setAttribute('aria-expanded', 'false'); });
  if (!wasOpen) { card.classList.add('open'); card.setAttribute('aria-expanded', 'true'); }
  else if (window.matchMedia('(hover: none)').matches) card.blur();
}
objCards.forEach(card => {
  card.addEventListener('click', (e) => {
    if (e.target.closest('a')) return;
    toggleCard(card);
  });
  card.addEventListener('keydown', (e) => {
    if (e.target !== card) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleCard(card); }
  });
});

// Interactive 1-axis constructor (06)
const axes = {
  barrier: ['Клики издалека', 'Страх автопилота', 'Скепсис к ИИ-аудиту', 'Хватит Google-профиля'],
  opening: ['Триггер (боль)', 'Результат (итог)'],
  carrier: ['Рабочий POV', 'Подсмотренная сториз', 'Честный AI-хук', 'Инфотейнмент'],
  style: ['Живой UGC', 'Рисованный / плоский', '3D-персонаж'],
};
const state = { barrier: 0, opening: 0, carrier: 0, style: 0 };

function renderBuilder() {
  for (const key of Object.keys(axes)) {
    const val = axes[key][state[key]];
    const btn = document.querySelector(`.axis-pill[data-axis="${key}"] b`);
    const cell = document.querySelector(`[data-live="${key}"]`);
    if (btn) btn.textContent = val;
    if (cell) cell.textContent = val;
  }
}

document.querySelectorAll('.axis-pill').forEach(btn => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.axis;
    state[key] = (state[key] + 1) % axes[key].length;
    renderBuilder();
  });
});
renderBuilder();

// Modal video player
const dialog = document.getElementById('player');
const video = dialog?.querySelector('video');
const titleEl = document.getElementById('player-title');
const metaEl = dialog?.querySelector('.player-source');
const directEl = dialog?.querySelector('.player-direct');

document.addEventListener('click', (e) => {
  const trigger = e.target.closest('[data-video]');
  if (!trigger || !dialog || !video) return;
  e.preventDefault();
  const href = trigger.getAttribute('href').split('#')[0];
  const start = parseFloat(trigger.dataset.start || '0');
  const title = trigger.dataset.video || 'Видео';
  const meta = trigger.dataset.meta || '';
  const poster = trigger.dataset.poster || '';

  titleEl.textContent = title;
  if (poster) video.setAttribute('poster', poster); else video.removeAttribute('poster');
  video.src = href;
  video.currentTime = Number.isFinite(start) ? start : 0;

  if (meta) {
    metaEl.href = meta;
    metaEl.hidden = false;
  } else {
    metaEl.hidden = true;
  }
  directEl.href = href;

  dialog.showModal();
  video.play().catch(() => {});
});

dialog?.addEventListener('close', () => {
  if (!video) return;
  video.pause();
  video.removeAttribute('src');
  video.load();
});

// v10.1: info popovers. Desktop (mouse): hover or click opens the card rising from its button;
// click pins it. Narrow or touch screens: card centered with a dimmed backdrop (native popover).
(() => {
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  const anchorMode = () => canHover.matches && innerWidth >= 700;
  const GAP = 12, EDGE = 12;
  let hideTimer = null;

  function place(pop, btn) {
    pop.classList.remove('below');
    const b = btn.getBoundingClientRect();
    const w = pop.offsetWidth, h = pop.offsetHeight;
    const cx = b.left + b.width / 2;
    const left = Math.min(Math.max(cx - w / 2, EDGE), innerWidth - w - EDGE);
    let top = b.top - h - GAP;
    if (top < EDGE) { top = b.bottom + GAP; pop.classList.add('below'); }
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    pop.style.setProperty('--arrow-x', Math.min(Math.max(cx - left, 18), w - 18) + 'px');
  }

  function open(pop, btn, pinned) {
    clearTimeout(hideTimer);
    const anchored = anchorMode();
    pop.classList.toggle('anchored', anchored);
    if (!anchored) { pop.style.left = pop.style.top = ''; }
    pop.dataset.pinned = pinned ? '1' : '';
    pop._btn = btn;
    if (!pop.matches(':popover-open')) pop.showPopover();
    if (anchored) place(pop, btn);
  }

  document.querySelectorAll('[popovertarget]').forEach(btn => {
    const pop = document.getElementById(btn.getAttribute('popovertarget'));
    if (!pop || !pop.classList.contains('popover-card')) return;
    btn.removeAttribute('popovertarget');           // JS owns open/close from here
    btn.setAttribute('aria-haspopup', 'dialog');

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      // light dismiss may already have closed it on pointerdown: treat that as "close" too
      const justClosedPinned = pop._closedPinnedBy === btn && performance.now() - pop._closedAt < 400;
      const isOpen = pop.matches(':popover-open') && pop._btn === btn;
      if (justClosedPinned) { pop._closedPinnedBy = null; return; }
      if (isOpen && pop.dataset.pinned) pop.hidePopover();
      else open(pop, btn, true);
    });
    btn.addEventListener('mouseenter', () => { if (anchorMode()) open(pop, btn, pop.dataset.pinned && pop._btn === btn); });
    const leave = () => {
      if (!anchorMode() || pop.dataset.pinned) return;
      hideTimer = setTimeout(() => { if (pop.matches(':popover-open')) pop.hidePopover(); }, 180);
    };
    btn.addEventListener('mouseleave', leave);
    pop.addEventListener('toggle', (e) => {
      if (e.newState !== 'closed') return;
      pop._closedAt = performance.now();
      pop._closedPinnedBy = pop.dataset.pinned ? pop._btn : null;
      pop.dataset.pinned = '';
    });
    pop.addEventListener('mouseenter', () => clearTimeout(hideTimer));
    pop.addEventListener('mouseleave', leave);
  });

  const reposition = () => document.querySelectorAll('.popover-card.anchored:popover-open')
    .forEach(p => p._btn && place(p, p._btn));
  addEventListener('resize', () => document.querySelectorAll('.popover-card:popover-open').forEach(p => p.hidePopover()));
  addEventListener('scroll', reposition, { passive: true, capture: true });
})();
