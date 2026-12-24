'use strict';

const byId = id => document.getElementById(id);
const all = selector => Array.from(document.querySelectorAll(selector));
const resume = byId('social-resume').href;
const photo = document.querySelector('.avatar-img');
photo.addEventListener('error', () => photo.remove());
if (photo.complete && !photo.naturalWidth) photo.remove();

function setDate() {
  byId('date-text').textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
  });
}
setDate();
setInterval(setDate, 60000);

// Navigation and non-blocking entrance
const menu = byId('menu');
function closeMenu() { menu.setAttribute('aria-expanded', 'false'); }
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
document.addEventListener('click', e => { if (!menu.contains(e.target)) closeMenu(); });
document.addEventListener('focusin', e => { if (!byId('navbar').contains(e.target)) closeMenu(); });
const sectionLinks = all('.nav-links a');
const sections = sectionLinks.map(link => document.querySelector(link.hash));
let currentSection;
function updateNav() {
  const index = sections.reduce((prev, section, i) =>
    section.getBoundingClientRect().top <= window.innerHeight * .35 ? i : prev, -1);
  if (currentSection === index) return;
  currentSection = index;
  sectionLinks.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updateNav, { passive: true });
updateNav();
if (window.IntersectionObserver) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      reveal.unobserve(entry.target);
    }
  }, { threshold: .03 });
  all('.reveal').forEach(el => reveal.observe(el));
}

// Contact dialog
const modal = byId('contact-modal');
const opener = byId('nav-contact-open');
function showContact(open) {
  modal.classList.toggle('open', open);
  modal.setAttribute('aria-hidden', String(!open));
  document.body.style.overflow = open ? 'hidden' : '';
  all('main,nav,footer,.skip').forEach(el => { el.inert = open; });
  (open ? byId('modal-close-btn') : opener).focus();
}
opener.addEventListener('click', () => showContact(true));
byId('modal-close-btn').addEventListener('click', () => showContact(false));
byId('modal-backdrop').addEventListener('click', () => showContact(false));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (modal.classList.contains('open')) showContact(false);
    if (menu.getAttribute('aria-expanded') === 'true') { closeMenu(); menu.focus(); }
  }
  if (e.key !== 'Tab' || !modal.classList.contains('open')) return;
  const first = byId('modal-close-btn'), last = byId('modal-resume');
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

all('.accordion').forEach((panel, index) => {
  const head = panel.querySelector('.accordion-header');
  const body = panel.querySelector('.accordion-body');
  function setOpen(open) {
    panel.classList.toggle('open', open);
    head.setAttribute('aria-expanded', String(open));
    body.inert = !open;
  }
  setOpen(index === 0);
  head.addEventListener('click', () => setOpen(!panel.classList.contains('open')));
  head.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); head.click(); }
  });
});

// The star and the terminal share the same palette control.
const palettes = ['lavender', 'mint', 'peach'];
let paletteIndex = 0;
function choosePalette(index) {
  paletteIndex = index;
  const name = palettes[index];
  document.documentElement.dataset.palette = name;
  byId('palette').title = 'Switch colors · ' + name;
  try { localStorage.setItem('darshan-palette', name); } catch {}
  return name;
}
try {
  const saved = palettes.indexOf(localStorage.getItem('darshan-palette'));
  if (saved > 0) choosePalette(saved);
} catch {}
function nextPalette() {
  return choosePalette((paletteIndex + 1) % palettes.length);
}
byId('palette').addEventListener('click', nextPalette);

// A small business card opens from the portrait. Native dialog supplies focus and Escape.
const profile = byId('profile');
byId('portrait').addEventListener('click', () => profile.showModal());
byId('profile-close').addEventListener('click', () => profile.close());
profile.addEventListener('click', e => { if (e.target === profile) profile.close(); });
for (const button of all('.copy-email')) {
  let timer;
  button.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(byId('social-email').href.slice(7));
      button.textContent = 'Email copied ✓';
    } catch {
      button.textContent = 'Select the address above to copy';
    }
    timer = setTimeout(() => { button.textContent = 'Copy email address'; }, 2200);
  });
}

// Filter without changing the card URLs. Deep links also work after filtering.
const filters = all('#filters button');
const cards = all('.project-card');
function showProjects(category) {
  filters.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === category)));
  let count = 0;
  cards.forEach(card => {
    card.hidden = category !== 'all' && !card.dataset.tags.split(' ').includes(category);
    if (!card.hidden) count++;
  });
  byId('filter-status').textContent = count + ' projects shown';
}
filters.forEach(b => b.addEventListener('click', () => showProjects(b.dataset.filter)));
byId('filters').hidden = false;
function revealDestination(hash) {
  const card = cards.find(item => '#' + item.id === hash);
  if (card && card.hidden) {
    showProjects('all');
    card.scrollIntoView({ block: 'start' });
  }
}
document.addEventListener('click', event => {
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor) revealDestination(anchor.hash);
}, true);
window.addEventListener('hashchange', () => revealDestination(window.location.hash));

// Terminal uses the same destinations as the portfolio, including the résumé.
(function initTerminal() {
  const input = byId('terminal-input'), output = byId('terminal-output');
  const history = [];
  let cursor = -1;
  function line(text, color = 'white', href) {
    const row = document.createElement('div');
    const item = document.createElement(href ? 'a' : 'span');
    item.textContent = text;
    item.className = 't-' + color;
    if (href) {
      item.href = href;
      if (href.startsWith('https:')) { item.target = '_blank'; item.rel = 'noopener noreferrer'; }
    }
    row.append(item);
    output.append(row);
  }
  const commands = {
    help() {
      line('whoami · projects · skills · awards · contact · resume · theme · clear', 'yellow');
      line('Use ↑ and ↓ for history. Tab completes a command.', 'dim');
    },
    whoami() {
      line('Darshan K. Pakhale  /  Pune, India', 'green');
      line('B.E. Computer Engineering · PVGCOET · 2024–28');
      line('Python · SQL · FastAPI · React · Machine learning', 'cyan');
      line('Try a command below or type help.', 'dim');
    },
    skills() {
      line('Backend   Python, FastAPI, Node.js, Express, SQL');
      line('Frontend  React, Next.js, JavaScript');
      line('Data      Pandas, scikit-learn, GNNs, RAG');
      line('Tools     Docker, AWS EC2, n8n, Git');
    },
    projects() {
      all('.project-card').forEach(card => line(card.querySelector('h3').textContent + ' ↘', 'cyan', '#' + card.id));
    },
    awards() {
      line('3rd place · IIIT Pune Hackathon · GraphSentinel', 'yellow');
      line('3rd place · APCOE Project Expo', 'yellow');
    },
    contact() {
      line('darshanpakhale06@gmail.com', 'cyan', byId('social-email').href);
      line('LinkedIn ↗', 'cyan', byId('social-linkedin').href);
      line('GitHub ↗', 'cyan', byId('social-github').href);
      line('Résumé PDF ↗', 'cyan', resume);
    },
    resume() {
      line('View résumé PDF ↗', 'cyan', resume);
      window.open(resume, '_blank', 'noopener,noreferrer');
    },
    theme() {
      line('Palette changed to ' + nextPalette() + '. Tap the star to switch again.', 'yellow');
    },
    clear() { output.replaceChildren(); }
  };
  function run(value) {
    const cmd = value.trim().toLowerCase();
    if (!cmd) return;
    cursor = -1;
    history.unshift(cmd);
    if (history.length > 50) history.pop();
    line('darshan:~$ ' + cmd, 'green');
    if (Object.hasOwn(commands, cmd)) commands[cmd]();
    else line('Unknown command. Type help to see the list.', 'pink');
    while (output.childElementCount > 120) output.firstChild.remove();
    output.scrollTop = output.scrollHeight;
  }
  byId('command-form').addEventListener('submit', e => {
    e.preventDefault(); run(input.value); input.value = '';
  });
  all('.shortcuts button').forEach(button => button.addEventListener('click', () => run(button.textContent)));
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      cursor = Math.max(-1, Math.min(history.length - 1, cursor + (e.key === 'ArrowUp' ? 1 : -1)));
      input.value = history[cursor] || '';
    } else if (e.key === 'Tab' && !e.shiftKey && input.value) {
      const match = Object.keys(commands).find(k => k.startsWith(input.value.toLowerCase()));
      if (match && match !== input.value) { e.preventDefault(); input.value = match; }
    }
  });
  run('whoami');
})();

// Scratchpad keeps the original chalk tools and works with touch, pen and mouse.
(function initDoodleCanvas() {
  const canvas = byId('doodle-canvas'), ctx = canvas.getContext('2d');
  const colors = { 'tool-white': '#f5f5f5', 'tool-yellow': '#ffd166', 'tool-coral': '#ff4d6d' };
  let tool = 'tool-white', active = null;
  canvas.style.height = '260px';
  function resize() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(canvas.clientWidth * ratio);
    if (!width || (width === canvas.width && canvas.height === Math.round(260 * ratio))) return;
    const copy = document.createElement('canvas');
    copy.width = canvas.width; copy.height = canvas.height;
    copy.getContext('2d').drawImage(canvas, 0, 0);
    canvas.width = width; canvas.height = Math.round(260 * ratio);
    ctx.drawImage(copy, 0, 0, canvas.width, canvas.height);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);
  all('.doodle-tool-btn').forEach(btn => btn.addEventListener('click', () => {
    tool = btn.id;
    all('.doodle-tool-btn').forEach(item => {
      item.setAttribute('aria-pressed', String(item === btn));
      item.classList.toggle('active', item === btn);
    });
  }));
  const undo = byId('doodle-undo');
  const snapshots = [];
  function saveDrawing() {
    const snapshot = document.createElement('canvas');
    snapshot.width = canvas.width;
    snapshot.height = canvas.height;
    snapshot.getContext('2d').drawImage(canvas, 0, 0);
    snapshots.push(snapshot);
    if (snapshots.length > 10) snapshots.shift();
    undo.disabled = false;
  }
  undo.addEventListener('click', () => {
    if (!snapshots.length || active !== null) return;
    ctx.save();
    ctx.resetTransform();
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(snapshots.pop(), 0, 0, canvas.width, canvas.height);
    ctx.restore();
    undo.disabled = !snapshots.length;
  });
  byId('doodle-clear').addEventListener('click', () => {
    if (active !== null) return;
    saveDrawing();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  });
  canvas.addEventListener('pointerdown', e => {
    if (active !== null) return;
    saveDrawing();
    active = e.pointerId; canvas.setPointerCapture(active);
    const erase = tool === 'tool-eraser';
    ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    ctx.strokeStyle = colors[tool] || 'black';
    ctx.lineWidth = erase ? 18 : 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(e.offsetX, e.offsetY); ctx.lineTo(e.offsetX+.01,e.offsetY); ctx.stroke();
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== active) return;
    ctx.lineTo(e.offsetX, e.offsetY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(e.offsetX, e.offsetY);
  });
  canvas.addEventListener('lostpointercapture', e => { if (active === e.pointerId) active = null; });
})();
