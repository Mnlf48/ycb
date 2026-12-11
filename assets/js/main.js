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
const contactDialog = document.querySelector('#contact-dialog');
const contactForm = contactDialog.querySelector('.contact-form');
const contactScroll = contactDialog.querySelector('.contact-scroll');
const contactConfirmation = contactDialog.querySelector('.contact-confirmation p');
let contactTrigger;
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
  const opening = heroCard.dataset.menuState !== 'open';
  if (opening && window.scrollY > 0 && !heroCard.hasAttribute('data-nav-floating') &&
      window.matchMedia('(width < 64rem)').matches) {
    // Keep the hero frame and its close button visible when the page is slightly scrolled.
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  setMenuOpen(opening);
});

document.addEventListener('click', async (event) => {
  const link = event.target.closest('[data-contact-dialog], .hero-nav a[href^="#"], .hero-links a[href^="#"], .footer-top[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

  if (link.hasAttribute('data-contact-dialog') && typeof contactDialog.showModal === 'function') {
    event.preventDefault();
    if (contactDialog.open) return;
    if (heroCard.dataset.menuState === 'open') setMenuOpen(false);
    document.dispatchEvent(new Event('site-navigation'));
    contactTrigger = link;
    resetContactMotion();
    contactDialog.showModal();
    return;
  }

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
    const focusTarget = target.matches('a[href]') ? target
      : target.querySelector('h1, h2') ?? target.closest('section')?.querySelector('h2') ?? target;
    if (focusTarget.tabIndex < 0) focusTarget.tabIndex = -1;
    focusTarget.focus({ preventScroll: true });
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

function resetContactMotion() {
  contactDialog.removeAttribute('data-fading');
  contactConfirmation.textContent = '';
  contactScroll.inert = false;
}

function dismissContact() {
  if (contactDialog.hasAttribute('data-fading')) return;
  if (!menuMotion.matches) {
    contactDialog.close();
    return;
  }
  contactScroll.inert = true;
  contactDialog.dataset.fading = 'dismiss';
}

contactDialog.querySelector('.contact-dismiss').addEventListener('click', dismissContact);
contactDialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  dismissContact();
});
contactDialog.addEventListener('close', () => {
  if (contactDialog.open) return;
  resetContactMotion();
  contactTrigger?.focus({ preventScroll: true });
});
contactConfirmation.addEventListener('animationend', () => {
  if (contactDialog.open && !contactDialog.hasAttribute('data-fading')) contactDialog.dataset.fading = 'sent';
});
contactDialog.addEventListener('animationend', (event) => {
  if (contactDialog.hasAttribute('data-fading') && event.target === contactDialog && !event.pseudoElement &&
      (event.animationName === 'contact-fade' || event.animationName === 'contact-depart')) {
    contactDialog.close();
  }
});

contactForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (contactDialog.hasAttribute('data-fading')) return;
  contactForm.reset();
  contactScroll.inert = true;
  contactConfirmation.textContent = 'Successfully Sent';
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && heroCard.dataset.menuState === 'open') {
    setMenuOpen(false);
    menuButton.focus();
  }
});

const photoFlow = document.querySelector('.showcase-flow');
const photoToggles = photoFlow.querySelectorAll('.showcase-photo-toggle');
const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');

photoFlow.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'touch') photoFlow.dataset.photoInput = 'touch';
}, { passive: true });
photoFlow.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'mouse' && photoFlow.dataset.photoInput !== 'mouse') {
    photoFlow.dataset.photoInput = 'mouse';
  }
}, { passive: true });

photoToggles.forEach((toggle) => {
  toggle.hidden = false;
  toggle.addEventListener('click', (event) => {
    if (fineHover.matches && event.detail > 0 && event.pointerType !== 'touch') return;

    const open = toggle.getAttribute('aria-pressed') === 'false';
    photoToggles.forEach((button) => {
      const selected = button === toggle && open;
      button.setAttribute('aria-pressed', String(selected));
      button.querySelector('.showcase-photo-label').textContent = selected ? 'Show illustration' : 'View photo';
      button.closest('.showcase-stage').toggleAttribute('data-photo-open', selected);
    });
  });
});

(() => {
  const wheelMotion = window.matchMedia('(any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  const page = document.scrollingElement;
  let frame;
  let target;
  let lastPosition;
  let lastTime;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const pageScrollBlocked = () => contactDialog.open || heroCard.dataset.menuState === 'open' || !navWipe.hidden;

  function stopWheelScroll() {
    cancelAnimationFrame(frame);
    frame = undefined;
  }

  function scrollFrame(now) {
    frame = undefined;
    const top = page.scrollTop;
    if (Math.abs(top - lastPosition) > 1 || pageScrollBlocked()) return;

    const distance = target - top;
    const blend = 1 - Math.exp(-clamp(now - lastTime, 0, 48) / 85);
    const step = Math.sign(distance) * Math.min(Math.abs(distance), Math.max(1, Math.abs(distance) * blend));
    page.scrollTo({ top: top + step, behavior: 'instant' });
    lastPosition = page.scrollTop;
    lastTime = now;
    if (Math.abs(target - lastPosition) > 1) frame = requestAnimationFrame(scrollFrame);
  }

  function wheelScrollsInside(event) {
    for (const element of event.composedPath()) {
      if (element === page || element === document.body) break;
      if (element instanceof Element && element.scrollHeight > element.clientHeight &&
          /^(auto|scroll|overlay)$/.test(getComputedStyle(element).overflowY)) return true;
    }
    return false;
  }

  function onPageWheel(event) {
    const mode = event.deltaMode;
    const { deltaX, deltaY } = event;
    // Leave precise deltas and page-sized wheel gestures with the browser.
    const wheelStep = mode === WheelEvent.DOM_DELTA_LINE ||
      (mode === WheelEvent.DOM_DELTA_PIXEL && Math.abs(deltaY) >= 60 && Number.isInteger(deltaY));
    if (!wheelStep || !deltaY || deltaX || !event.cancelable || event.defaultPrevented ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        pageScrollBlocked() || wheelScrollsInside(event)) {
      stopWheelScroll();
      return;
    }

    const top = page.scrollTop;
    const maxPending = page.clientHeight * .5;
    const distance = deltaY * (mode === WheelEvent.DOM_DELTA_LINE ? 16 : 1) * .82;
    const continuing = frame !== undefined && Math.abs(top - lastPosition) <= 1 && (target - top) * deltaY > 0;
    const start = continuing ? target : top;
    const pending = clamp(start + distance - top, -maxPending, maxPending);
    target = clamp(top + pending, 0, page.scrollHeight - page.clientHeight);
    if (target === top) {
      stopWheelScroll();
      return;
    }

    event.preventDefault();
    lastPosition = top;
    if (frame === undefined) {
      lastTime = performance.now();
      frame = requestAnimationFrame(scrollFrame);
    }
  }

  function syncWheelMotion() {
    if (wheelMotion.matches) {
      window.addEventListener('wheel', onPageWheel, { passive: false });
    } else {
      window.removeEventListener('wheel', onPageWheel);
      stopWheelScroll();
    }
  }

  document.addEventListener('site-navigation', stopWheelScroll);
  window.addEventListener('pointerdown', stopWheelScroll, { passive: true });
  window.addEventListener('keydown', stopWheelScroll);
  window.addEventListener('resize', stopWheelScroll);
  window.addEventListener('pagehide', stopWheelScroll);
  wheelMotion.addEventListener('change', syncWheelMotion);
  syncWheelMotion();
})();
