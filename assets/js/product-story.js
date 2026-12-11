(() => {
  const story = document.querySelector('.product-story');
  const card = story.querySelector('.story-card');
  const showcase = document.querySelector('.how-section');
  const entries = showcase.querySelectorAll('.showcase-entry');
  const business = document.querySelector('.business-panel');
  const plans = document.querySelector('.plans');
  const plansPanel = plans.querySelector('.plans-panel');
  const plansHeading = plansPanel.querySelector('.plans-heading');
  const planStack = plansPanel.querySelector('.plan-stack');
  const planCards = [...planStack.children];
  const closing = document.querySelector('.closing-panel');
  const footer = document.querySelector('.footer-panel');
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const storyViewport = window.matchMedia(
    '(min-width: 56rem) and (min-height: 38rem), (orientation: portrait) and (min-height: 30rem)'
  );
  const deckViewport = window.matchMedia('(min-width: 52rem) and (min-height: 42rem)');
  const narrowDeck = window.matchMedia('(max-width: 51.999rem)');
  let frame;
  let lastStoryProgress;

  const unit = (value) => Math.max(0, Math.min(1, value));

  function update() {
    frame = undefined;

    const viewport = document.documentElement.clientHeight;
    const drawLine = viewport * .88;
    const showcaseBounds = showcase.getBoundingClientRect();
    const ribbonStart = showcaseBounds.height * .12;
    const ribbon = unit((drawLine - showcaseBounds.top - ribbonStart) / Math.max(1, showcaseBounds.height - ribbonStart));
    const rises = Array.from(entries, (entry) => unit((viewport * .98 - entry.getBoundingClientRect().top) / (viewport * .54)));
    const businessBounds = business.getBoundingClientRect();
    const businessProgress = unit((drawLine - businessBounds.top) / Math.max(1, businessBounds.height));
    const closingProgress = unit((viewport * .96 - closing.getBoundingClientRect().top) / (viewport * .47));
    const footerProgress = unit((viewport * .98 - footer.getBoundingClientRect().top) / (viewport * .33));

    const bounds = story.getBoundingClientRect();
    let storyProgress = unit((viewport * .92 - bounds.top) / Math.max(1, bounds.height));
    if (storyViewport.matches) {
      const inset = parseFloat(getComputedStyle(card).top);
      const travel = Math.max(1, story.offsetHeight - card.offsetHeight);
      storyProgress = unit((inset - bounds.top) / travel);
    }
    const progress = storyProgress.toFixed(4);
    if (progress !== lastStoryProgress) {
      story.style.setProperty('--story-progress', progress);
      lastStoryProgress = progress;
    }

    if (plans.hasAttribute('data-plans-motion')) {
      const lead = viewport * .45;
      const travel = Math.max(1, plans.offsetHeight - plansPanel.offsetHeight);
      const progress = unit((lead - plans.getBoundingClientRect().top) / (lead + travel));
      plans.style.setProperty('--starter-rise', unit(progress / .45).toFixed(4));
      plans.style.setProperty('--pro-rise', unit((progress - .47) / .39).toFixed(4));
    } else if (narrowDeck.matches) {
      const stackTop = planStack.getBoundingClientRect().top;
      planCards.forEach((plan) => {
        const distance = Math.min(plan.offsetHeight * .6, viewport * .4);
        const entry = unit((viewport - stackTop - plan.offsetTop) / Math.max(1, distance));
        plan.style.setProperty('--plan-entrance', (1 - (1 - entry) ** 2).toFixed(4));
      });
    }

    showcase.style.setProperty('--ribbon-offset', (1 - ribbon).toFixed(4));
    business.style.setProperty('--business-progress', businessProgress.toFixed(4));
    closing.style.setProperty('--closing-progress', closingProgress.toFixed(4));
    footer.style.setProperty('--footer-progress', footerProgress.toFixed(4));
    entries.forEach((entry, index) => {
      const reveal = 1 - (1 - rises[index]) ** 2;
      entry.style.setProperty('--stage-shift', `${Math.round(58 * (1 - reveal))}px`);
      entry.style.setProperty('--stage-scale', (.95 + .05 * reveal).toFixed(3));
    });
  }

  function requestUpdate() {
    if (motion.matches && frame === undefined) frame = requestAnimationFrame(update);
  }

  function syncPlanMotion() {
    let stackPlans = deckViewport.matches;
    if (motion.matches && narrowDeck.matches) {
      const panel = getComputedStyle(plansPanel);
      const section = getComputedStyle(plans);
      const spacing = [panel.paddingBlockStart, panel.paddingBlockEnd, section.paddingBlockStart,
        section.paddingBlockEnd, getComputedStyle(planStack).marginBlockStart];
      const tallestCard = Math.max(...planCards.map((plan) => plan.offsetHeight));
      const requiredHeight = plansHeading.offsetHeight + tallestCard
        + spacing.reduce((total, value) => total + parseFloat(value), 0);
      // Leave room for the tilted card corners inside the sticky panel.
      stackPlans = requiredHeight + 12 <= document.documentElement.clientHeight;
    }
    plans.toggleAttribute('data-plans-motion', motion.matches && stackPlans);
  }

  function syncPreference() {
    const pinStory = motion.matches && storyViewport.matches;
    story.toggleAttribute('data-story-motion', pinStory);
    syncPlanMotion();
    if (!motion.matches) {
      lastStoryProgress = undefined;
      story.style.removeProperty('--story-progress');
    }
    cancelAnimationFrame(frame);
    frame = undefined;
    if (motion.matches) {
      update();
    } else {
      showcase.style.removeProperty('--ribbon-offset');
      business.style.removeProperty('--business-progress');
      closing.style.removeProperty('--closing-progress');
      footer.style.removeProperty('--footer-progress');
      planCards.forEach((plan) => plan.style.removeProperty('--plan-entrance'));
      entries.forEach((entry) => {
        entry.style.removeProperty('--stage-shift');
        entry.style.removeProperty('--stage-scale');
      });
    }
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', () => {
    syncPlanMotion();
    requestUpdate();
  });
  business.addEventListener('toggle', requestUpdate, { capture: true });
  motion.addEventListener('change', syncPreference);
  storyViewport.addEventListener('change', syncPreference);
  deckViewport.addEventListener('change', syncPreference);
  syncPreference();

  const planResize = new ResizeObserver(() => {
    syncPlanMotion();
    requestUpdate();
  });
  planResize.observe(plansHeading);
  planCards.forEach((plan) => planResize.observe(plan));
})();
