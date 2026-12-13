// LILYWICK, a Compass Digital concept page. Contacts are Compass Digital's own.
const CONFIG = {
  whatsapp: '94763651998',
  whatsappLabel: '+94 76 365 1998',
  email: 'info@compassdigital.space',
  address: 'Colombo, Sri Lanka',
};

const PETAL_PHOTOS = [
  'https://images.unsplash.com/photo-1774629619363-ffa8c6c17436?auto=format&fit=crop&w=900&q=70',
  'https://images.unsplash.com/photo-1766185387603-f03cb6d658fa?auto=format&fit=crop&w=900&q=70',
  'https://images.unsplash.com/photo-1492552085122-36706c238263?auto=format&fit=crop&w=900&q=70',
  'https://images.unsplash.com/photo-1775133263714-848c8fe09e73?auto=format&fit=crop&w=900&q=70',
  'https://images.unsplash.com/photo-1780756817394-9a5414ce47a1?auto=format&fit=crop&w=900&q=70',
];

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const smallScreen = matchMedia('(max-width: 767px)').matches;
const lowPower = (navigator.hardwareConcurrency || 8) <= 4 && smallScreen;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}

/* Contacts from CONFIG */
$$('[data-config="whatsapp"]').forEach((a) => { a.href = `https://wa.me/${CONFIG.whatsapp}`; a.textContent = CONFIG.whatsappLabel; });
$$('[data-config="email"]').forEach((a) => { a.href = `mailto:${CONFIG.email}`; a.textContent = CONFIG.email; });
$$('[data-config="address"]').forEach((el) => { el.textContent = CONFIG.address; });

/* Chapters and the scroll position they stand for in the 3D walk */
const hero = $('#top');
const chapters = $$('.chapter');
// key ranges: hero 0..1, ring k (1..5) spans 2k-1 .. 2k+1, centre 11..12
const anchors = [{ el: hero, t0: 0, t1: 1 }, ...chapters.map((el, i) => (i < 5 ? { el, t0: 2 * i + 1, t1: 2 * i + 3 } : { el, t0: 11, t1: 12 }))];
const ringIcons = $$('.ringnav .r');
const ringCore = $('.ringnav .core');
const ringLabel = $('.ringnav-label');
const mapLinks = $$('.ringmap-links a');

function walkProgress() {
  const y = scrollY + innerHeight * 0.5;
  for (let i = anchors.length - 1; i >= 0; i--) {
    const { el, t0, t1 } = anchors[i];
    const top = el.offsetTop, h = el.offsetHeight;
    if (y >= top) return Math.min(t1, t0 + ((y - top) / h) * (t1 - t0));
  }
  return 0;
}

function currentRing() {
  const mid = innerHeight * 0.5;
  let idx = 0;
  chapters.forEach((el, i) => { const r = el.getBoundingClientRect(); if (r.top < mid && r.bottom > mid) idx = i + 1; });
  return idx; // 0 hero/after, 1..5 rings, 6 centre
}

function paintRing(idx) {
  ringIcons.forEach((c, i) => { c.classList.toggle('on', idx > i + 1 || idx === 6); c.classList.toggle('now', idx === i + 1); });
  ringCore.classList.toggle('on', idx === 6);
  ringLabel.textContent = idx === 0 ? 'Rings' : idx === 6 ? 'Centre' : `Ring ${idx} of 5`;
  chapters.forEach((el, i) => el.classList.toggle('active', i + 1 === idx));
  mapLinks.forEach((a) => (Number(a.dataset.ring) === idx ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
}

/* Ring map (navigation) */
const ringBtn = $('.ringnav');
const ringMap = $('#ringmap');
function openMap() {
  ringMap.hidden = false; ringBtn.setAttribute('aria-expanded', 'true');
  (mapLinks.find((a) => a.hasAttribute('aria-current')) || mapLinks[0]).focus();
  document.body.style.overflow = 'hidden';
}
function closeMap(focusBack = true) {
  ringMap.hidden = true; ringBtn.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
  if (focusBack) ringBtn.focus();
}
ringBtn.addEventListener('click', () => (ringMap.hidden ? openMap() : closeMap()));
$('.ringmap-close').addEventListener('click', () => closeMap());
ringMap.addEventListener('click', (e) => {
  if (e.target === ringMap) closeMap();
  if (e.target.closest('a')) closeMap(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !ringMap.hidden) closeMap();
  if (e.key === 'Tab' && !ringMap.hidden) {
    const f = $$('a, button', ringMap);
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
});

/* Photo viewer for the lotus petals */
const viewer = $('.viewer');
const viewerImg = $('img', viewer);
$$('.petal').forEach((p) => p.addEventListener('click', () => {
  viewerImg.src = p.dataset.full;
  viewerImg.alt = p.getAttribute('aria-label').replace(', view larger', '');
  viewer.showModal();
}));
$('.viewer-close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });

/* Request form: palm-leaf strips tied into a bundle */
const form = $('#ola');
const leaves = $$('.leaf', form);
const bundleList = $('.bundle-list', form);
const tied = $('.tied', form);
const backBtn = $('[data-back]', form);
const tieBtn = $('[data-tie]', form);
const dateInput = $('#f-date');
const today = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
dateInput.min = iso(today);
const dateFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
let step = 0;
const answers = {};
const LEAF_TITLES = ['Name', 'Ring', 'Day', 'Guests', 'Reach you'];

function val(name) { const el = form.elements[name]; return el ? (el.value || '').trim() : ''; }
function showError(id, show) { const e = $('#' + id); if (e) e.hidden = !show; }

function validate(i) {
  if (i === 0) { const ok = val('name').length > 0; showError('e-name', !ok); $('#f-name').setAttribute('aria-invalid', String(!ok)); if (!ok) $('#f-name').focus(); return ok; }
  if (i === 1) { const ok = !!val('ring'); showError('e-ring', !ok); if (!ok) $('.leaf[data-step="2"] input').focus(); return ok; }
  if (i === 2) { const ok = !!dateInput.value && dateInput.value >= dateInput.min; showError('e-date', !ok); dateInput.setAttribute('aria-invalid', String(!ok)); if (!ok) dateInput.focus(); return ok; }
  return true;
}

function summaryOf(i) {
  if (i === 0) return val('name');
  if (i === 1) return val('ring');
  if (i === 2) return `${dateFmt.format(new Date(dateInput.value + 'T12:00:00'))}, ${val('time').toLowerCase()}`;
  if (i === 3) return val('guests') === '1' ? 'Just me' : `${val('guests')} people`;
  const phone = val('phone'), note = val('note');
  return [phone && `Phone ${phone}`, note].filter(Boolean).join(' · ') || 'By reply to this message';
}

function renderBundle() {
  bundleList.innerHTML = '';
  Object.keys(answers).map(Number).sort().forEach((i) => {
    const li = document.createElement('li');
    li.style.setProperty('--n', i);
    const span = document.createElement('span');
    const b = document.createElement('b');
    b.textContent = LEAF_TITLES[i] + ': ';
    span.append(b, document.createTextNode(answers[i]));
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Change';
    btn.setAttribute('aria-label', `Change ${LEAF_TITLES[i].toLowerCase()}`);
    btn.addEventListener('click', () => goTo(i));
    li.append(span, btn);
    bundleList.append(li);
  });
}

function goTo(i) {
  form.classList.remove('done');
  tied.hidden = true;
  step = i;
  leaves.forEach((l, k) => { l.hidden = k !== i; l.classList.toggle('enter', k === i); });
  backBtn.hidden = i === 0;
  tieBtn.textContent = i === leaves.length - 1 ? 'Tie the bundle' : 'Tie this leaf';
  const first = $('input:not([type="radio"]), textarea, input:checked, input', leaves[i]);
  if (first && document.activeElement !== document.body) first.focus({ preventScroll: true });
}

function messageText() {
  return [
    'Hello, I would like to request a visit (Lilywick concept page by Compass Digital).',
    `Name: ${answers[0]}`,
    `Ring: ${answers[1]}`,
    `Day: ${answers[2]}`,
    `Guests: ${answers[3]}`,
    `Reach me: ${answers[4]}`,
  ].join('\n');
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validate(step)) return;
  answers[step] = summaryOf(step);
  renderBundle();
  const nextOpen = leaves.findIndex((_, k) => !(k in answers));
  if (nextOpen === -1) {
    const text = messageText();
    $('.tied-text', form).textContent = text;
    $('[data-wa]', form).href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
    $('[data-mail]', form).href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Visit request (Lilywick concept)')}&body=${encodeURIComponent(text)}`;
    form.classList.add('done');
    tied.hidden = false;
    tied.focus();
  } else {
    goTo(nextOpen > step ? nextOpen : Math.min(step + 1, leaves.length - 1));
  }
});
backBtn.addEventListener('click', () => goTo(Math.max(0, step - 1)));
$('[data-untie]', form).addEventListener('click', () => goTo(0));
$$('.leaf input[type="radio"]', form).forEach((r) => r.addEventListener('change', () => showError('e-ring', false)));

/* Motion: hero entrance and the lotus opening */
function setupMotion() {
  const gsap = window.gsap;
  const lotus = $('.lotus');
  if (!gsap || !window.ScrollTrigger || reduceMotion) { lotus.style.setProperty('--open', 1); return; }
  gsap.registerPlugin(window.ScrollTrigger);
  gsap.from('.hero h1, .lead, .hero-actions', { y: 26, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.09 });
  const state = { open: 0 };
  gsap.to(state, {
    open: 1, ease: 'none',
    onUpdate: () => lotus.style.setProperty('--open', state.open.toFixed(3)),
    scrollTrigger: { trigger: '.lotus-stage', start: 'top 70%', end: 'bottom bottom', scrub: 0.6 },
  });
}

/* Scroll loop shared by the nav and the 3D walk */
let scene = null;
let ticking = false;
const stage = $('.stage');
const centre = $('#centre');
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    paintRing(currentRing());
    if (!scene) return;
    const inWalk = scrollY < centre.offsetTop + centre.offsetHeight - innerHeight * 0.3;
    stage.classList.toggle('on', inWalk);
    if (inWalk) { scene.setProgress(walkProgress()); scene.start(); } else scene.stop();
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { if (scene) scene.resize(); onScroll(); });

function bindPointer() {
  let dragging = false, lastX = 0;
  addEventListener('pointermove', (e) => {
    if (!scene || e.pointerType === 'touch') return;
    scene.setPointer((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
    if (dragging) { scene.nudge((e.clientX - lastX) * 0.004); lastX = e.clientX; }
  });
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.target.closest('a, button, input, textarea, label, .ch-text, dialog')) return;
    dragging = true; lastX = e.clientX;
  });
  addEventListener('pointerup', () => { dragging = false; });
}

async function start3D() {
  const use3D = !reduceMotion && !lowPower && webglAvailable();
  if (!use3D) { root.classList.add('no3d'); return; }
  try {
    const { createScene } = await import('./assets/js/scene.js');
    scene = createScene($('.scene'), { photos: PETAL_PHOTOS, mobile: smallScreen });
    root.classList.add('has3d');
    bindPointer();
    document.addEventListener('visibilitychange', () => { if (document.hidden) scene.stop(); else onScroll(); });
    onScroll();
  } catch (err) {
    console.error('3D scene failed, showing the still version', err);
    root.classList.remove('has3d');
    root.classList.add('no3d');
    scene = null;
  }
}

// Start last, after every constant above is declared.
paintRing(0);
setupMotion();
start3D();
