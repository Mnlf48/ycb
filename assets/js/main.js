const siteMenu = document.querySelector('#site-menu');
const menuButton = document.querySelector('.menu-toggle');
const heroCard = document.querySelector('.hero-layout');
const heroNav = heroCard.querySelector('.hero-nav');
const navRow = heroNav.querySelector('.nav-row');
const navWipe = document.querySelector('.nav-wipe');
const coveredContent = heroCard.querySelectorAll('.hero-copy, .hero-links');
const menuDrawing = heroCard.querySelector('.menu-strokes');
const menuStroke = menuDrawing.querySelector('path');
const menuMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');
const menuEdges = [
  (along, inward) => [along, inward],
  (along, inward) => [1 - inward, along],
  (along, inward) => [along, 1 - inward],
  (along, inward) => [inward, along]
];

function makeMenuRoute(width, height) {
  const entryIndex = Math.floor(Math.random() * menuEdges.length);
  const exitIndex = (entryIndex + 1 + Math.floor(Math.random() * (menuEdges.length - 1))) % menuEdges.length;
  const entry = menuEdges[entryIndex];
  const exit = menuEdges[exitIndex];
  const entryAlong = .2 + Math.random() * .6;
  const exitAlong = .2 + Math.random() * .6;
  const entryControl = entry(entryAlong, .38 + Math.random() * .29);
  const exitControl = exit(exitAlong, .38 + Math.random() * .29);
  const middle = [.31 + Math.random() * .38, .31 + Math.random() * .38];
  const middleControl = middle.map((coordinate, axis) => (
    coordinate - .19 * (exitControl[axis] - entryControl[axis]) + (Math.random() - .5) * .24
  ));
  const format = ([x, y]) => `${Math.round(x * width)} ${Math.round(y * height)}`;
  const overshoot = .22 + 60 / Math.min(width, height);

  // Start and finish beyond the chosen edges so the card clips both ends.
  return `M ${format(entry(entryAlong, -overshoot))} C ${format(entryControl)} ${format(middleControl)} ${format(middle)} S ${format(exitControl)} ${format(exit(exitAlong, -overshoot))}`;
}

function drawMenuStroke() {
  menuStroke.getAnimations().forEach((animation) => animation.cancel());
  const width = siteMenu.clientWidth;
  const height = siteMenu.clientHeight;
  menuDrawing.setAttribute('viewBox', `0 0 ${width} ${height}`);
  menuStroke.setAttribute('d', makeMenuRoute(width, height));
  menuStroke.style.setProperty('--menu-stroke-width', `${2.3 + Math.random() * .55}vw`);

  // The extra gap keeps the rounded end and the next dash clear of the path.
  const length = menuStroke.getTotalLength();
  const travel = length + 60;
  menuStroke.style.strokeDasharray = `${length}px ${length + 120}px`;
  if (!menuMotion.matches) return;

  const animation = menuStroke.animate(
    [
      { strokeDashoffset: `${travel}px`, easing: 'cubic-bezier(.28, .08, .21, 1)' },
      { strokeDashoffset: '0px', offset: .34 },
      { strokeDashoffset: '0px', offset: .69, easing: 'cubic-bezier(.32, 0, .58, 1)' },
      { strokeDashoffset: `${-travel}px` }
    ],
    {
      duration: 7600 + Math.random() * 1200,
      delay: 180 + Math.random() * 380,
      fill: 'both'
    }
  );

  animation.onfinish = () => {
    if (heroCard.dataset.menuState === 'open' && menuMotion.matches) {
      drawMenuStroke();
    }
  };
}

function setMenuOpen(open) {
  heroCard.dataset.menuState = open ? 'open' : 'closed';
  if (open) {
    drawMenuStroke();
  } else {
    menuStroke.getAnimations().forEach((animation) => animation.pause());
  }
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
  siteMenu.inert = !open;
  coveredContent.forEach((section) => { section.inert = open; });
}

siteMenu.inert = true;
heroCard.classList.add('menu-ready');
menuButton.hidden = false;

let lastNavScroll = window.scrollY;
let navFrame;

function syncNavbar(show = false) {
  const top = window.scrollY;
  const floating = heroNav.getBoundingClientRect().bottom <= 0;
  if (floating !== heroCard.hasAttribute('data-nav-floating')) {
    if (floating) heroNav.style.setProperty('--nav-space', `${heroNav.getBoundingClientRect().height}px`);
    else heroNav.style.removeProperty('--nav-space');
    heroCard.toggleAttribute('data-nav-floating', floating);
    if (heroCard.dataset.menuState === 'open') drawMenuStroke();
  }
  if (show || !floating || Math.abs(top - lastNavScroll) > 8) {
    heroCard.toggleAttribute('data-nav-hidden', floating && !show && top > lastNavScroll);
    lastNavScroll = top;
  }
}

window.addEventListener('scroll', () => {
  if (navFrame !== undefined) return;
  navFrame = requestAnimationFrame(() => {
    navFrame = undefined;
    syncNavbar();
  });
}, { passive: true });
window.addEventListener('resize', () => {
  syncNavbar(true);
  if (heroCard.dataset.menuState === 'open') drawMenuStroke();
});
window.addEventListener('pageshow', () => syncNavbar(true));

menuMotion.addEventListener('change', () => {
  if (heroCard.dataset.menuState === 'open') drawMenuStroke();
});

menuButton.addEventListener('click', () => {
  setMenuOpen(heroCard.dataset.menuState !== 'open');
});

document.addEventListener('click', async (event) => {
  const link = event.target.closest('.hero-nav a[href^="#"], .hero-links a[href^="#"], .footer-top[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const hash = link.hash;
  const target = document.getElementById(hash.slice(1));
  if (!target) return;
  document.dispatchEvent(new Event('site-navigation'));

  if (!menuMotion.matches || !navWipe.animate) {
    if (heroCard.dataset.menuState === 'open') setMenuOpen(false);
    return;
  }
  event.preventDefault();
  if (!navWipe.hidden) return;

  const wipeLabel = navWipe.firstElementChild;
  wipeLabel.textContent = hash === '#hero'
    ? 'Home'
    : link.dataset.wipeLabel ?? (link.querySelector('.menu-title') ?? link).textContent.trim();
  navWipe.hidden = false;
  const cover = navWipe.animate(
    [{ transform: 'translateY(-101%)' }, { transform: 'translateY(0)' }],
    { duration: 340, easing: 'cubic-bezier(.72, 0, .2, 1)', fill: 'both' }
  );
  const title = wipeLabel.animate(
    [{ opacity: 0, translate: '0 30%' }, { opacity: 1, translate: '0 0' }],
    { duration: 260, delay: 220, easing: 'ease-out', fill: 'both' }
  );

  try {
    await Promise.all([cover.finished, title.finished]);
    if (heroCard.dataset.menuState === 'open') setMenuOpen(false);
    if (hash !== location.hash) location.hash = hash;
    target.scrollIntoView({ behavior: 'instant' });
    syncNavbar(true);
    if (heroCard.hasAttribute('data-nav-floating')) {
      const navBottom = parseFloat(getComputedStyle(navRow).top) + navRow.offsetHeight;
      const offset = target.getBoundingClientRect().top - navBottom - 8;
      if (offset < 0) window.scrollBy({ top: offset, behavior: 'instant' });
      syncNavbar(true);
    }
    const heading = target.querySelector('h1, h2') ?? target.closest('section')?.querySelector('h2') ?? target;
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
    await navWipe.animate(
      [{ transform: 'translateY(0)' }, { transform: 'translateY(101%)' }],
      { duration: 480, easing: 'cubic-bezier(.72, 0, .2, 1)', fill: 'both' }
    ).finished;
  } catch (error) {
    if (error.name !== 'AbortError') throw error;
  } finally {
    navWipe.hidden = true;
    navWipe.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
  }
});

window.addEventListener('pagehide', () => {
  navWipe.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && heroCard.dataset.menuState === 'open') {
    setMenuOpen(false);
    menuButton.focus();
  }
});

const inquiryTopics = document.querySelector('.inquiry-topics');
const inquiryEmail = document.querySelector('.inquiry-email');
const inquiryMailto = inquiryEmail.getAttribute('href').split('?')[0];

function updateInquiryEmail() {
  const topic = inquiryTopics.querySelector('input:checked').value;
  const subject = encodeURIComponent(`NextUp inquiry - ${topic}`);
  inquiryEmail.href = `${inquiryMailto}?subject=${subject}`;
}

inquiryTopics.addEventListener('change', updateInquiryEmail);
window.addEventListener('pageshow', updateInquiryEmail);
updateInquiryEmail();
inquiryTopics.hidden = false;
