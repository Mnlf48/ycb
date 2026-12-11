(() => {
  const hero = document.querySelector('.hero-layout');
  const title = document.querySelector('#hero-title');
  const description = hero.querySelector('.hero-description');
  const coinLayer = hero.querySelector('.hero-coins');
  const floorRule = hero.querySelector('.hero-links');
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const compactCoinView = window.matchMedia('(width < 64rem), (pointer: coarse) and (width < 90rem)');
  const phoneCoinLane = window.matchMedia('(max-width: 47.999rem), (max-width: 63.999rem) and (max-height: 30rem)');
  const scrollKey = 'ycb:refresh-scroll';
  let returnScrollTop;

  window.addEventListener('pagehide', () => {
    try {
      const top = returnScrollTop ?? window.scrollY;
      sessionStorage.setItem(scrollKey, JSON.stringify({ url: location.href, top }));
    } catch {
      // Refresh can still use the browser's current position or the URL fragment.
    }
  });

  const introReady = playIntro();

  function readScrollPosition(url) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(scrollKey));
      if (saved?.url === url && Number.isFinite(saved.top) && saved.top >= 0) return saved.top;
    } catch {
      // Fall back to the browser's position or the URL fragment.
    }
  }

  function playIntro() {
    const intro = document.querySelector('.hero-intro');
    const surface = intro.querySelector('.hero-intro-surface');
    const counter = intro.querySelector('.hero-intro-counter');
    const hash = location.hash;
    const deepLink = hash && hash !== '#hero';
    const isRefresh = performance.getEntriesByType('navigation')[0]?.type === 'reload';
    if (!motion.matches || (!isRefresh && (deepLink || window.scrollY > 24)) || !surface.animate) {
      intro.remove();
      return Promise.resolve();
    }

    const url = location.href;
    const scrollRestoration = history.scrollRestoration;
    if (isRefresh) {
      returnScrollTop = readScrollPosition(url) ?? (window.scrollY || undefined);
      history.scrollRestoration = 'manual';
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    hero.classList.add('intro-playing');
    return new Promise((resolve) => {
      const events = new AbortController();
      let firstFrame;
      let counterFrame;
      let hold;
      let transition;
      let returnTimer;
      const safety = setTimeout(() => finish(true), 2100);

      function cancelReturn() {
        events.abort();
        clearTimeout(returnTimer);
        returnScrollTop = undefined;
      }

      function finish(restorePosition) {
        if (!intro.isConnected) {
          cancelReturn();
          return;
        }

        clearTimeout(safety);
        clearTimeout(hold);
        cancelAnimationFrame(counterFrame);
        transition?.cancel();
        intro.remove();
        hero.classList.remove('intro-playing');
        if (isRefresh) history.scrollRestoration = scrollRestoration;

        const hasDestination = returnScrollTop > 0 || (returnScrollTop === undefined && deepLink);
        if (restorePosition && isRefresh && hasDestination) {
          returnTimer = setTimeout(() => {
            const top = returnScrollTop;
            cancelReturn();
            if (location.href !== url) return;
            if (top === undefined) document.querySelector(':target')?.scrollIntoView({ behavior: 'smooth' });
            else window.scrollTo({ top, behavior: 'smooth' });
          }, 240);
        } else {
          cancelReturn();
        }
        resolve();
      }

      const dismiss = () => finish(false);

      function shrinkToCard() {
        if (isRefresh && window.scrollY !== 0) window.scrollTo({ top: 0, behavior: 'instant' });
        const card = hero.getBoundingClientRect();
        const scaleX = card.width / intro.clientWidth;
        const scaleY = card.height / intro.clientHeight;
        const radius = parseFloat(getComputedStyle(hero).borderTopLeftRadius);
        intro.classList.add('is-shrinking');
        transition = surface.animate([
          { transform: 'translate(0, 0) scale(1)', borderRadius: '0px' },
          {
            transform: `translate(${card.left}px, ${card.top}px) scale(${scaleX}, ${scaleY})`,
            borderRadius: `${radius / scaleX}px / ${radius / scaleY}px`
          }
        ], {
          duration: 740,
          easing: 'cubic-bezier(.72, 0, .2, 1)',
          fill: 'forwards'
        });
        transition.onfinish = () => finish(true);
      }

      function count(now) {
        firstFrame ??= now;
        const progress = Math.min(1, (now - firstFrame) / 670);
        counter.textContent = `${Math.floor(100 * (1 - (1 - progress) ** 1.55))}%`;
        if (progress < 1) {
          counterFrame = requestAnimationFrame(count);
        } else {
          hold = setTimeout(shrinkToCard, 210);
        }
      }

      const options = { signal: events.signal };
      window.addEventListener('pagehide', dismiss, options);
      window.addEventListener('resize', dismiss, options);
      window.addEventListener('scroll', () => {
        if (window.scrollY <= 24) return;
        // Some browsers restore scroll after deferred scripts have already run.
        if (isRefresh && intro.isConnected) window.scrollTo({ top: 0, behavior: 'instant' });
        else dismiss();
      }, options);
      window.addEventListener('hashchange', dismiss, options);
      document.addEventListener('site-navigation', dismiss, options);
      window.addEventListener('wheel', dismiss, { ...options, passive: true });
      window.addEventListener('touchmove', dismiss, { ...options, passive: true });
      window.addEventListener('keydown', (event) => {
        if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'End', 'Home', ' '].includes(event.key)) dismiss();
      }, options);
      document.addEventListener('focusin', dismiss, options);
      motion.addEventListener('change', dismiss, options);
      counterFrame = requestAnimationFrame(count);
    });
  }

  title.querySelectorAll('[data-hero-phrase]').forEach((phrase) => {
    const letters = Array.from(phrase.textContent, (letter) => {
      const glyph = document.createElement('span');
      glyph.className = 'hero-glyph';
      glyph.setAttribute('aria-hidden', 'true');
      const face = document.createElement('span');
      face.textContent = letter;
      glyph.append(face, face.cloneNode(true));
      return glyph;
    });
    phrase.replaceChildren(...letters);
  });

  title.addEventListener('pointerover', (event) => {
    const glyph = event.target.closest('.hero-glyph');
    if (!glyph || !motion.matches || event.pointerType === 'touch' ||
        glyph.firstElementChild.getAnimations().length) return;

    const bounds = glyph.getBoundingClientRect();
    const move = event.clientX < bounds.left + bounds.width / 2 ? 110 : -110;
    const timing = { duration: 410, easing: 'cubic-bezier(.34, .05, .28, 1)' };
    glyph.firstElementChild.animate([
      { transform: 'translateX(0)' },
      { transform: `translateX(${move}%)` }
    ], timing);
    glyph.lastElementChild.animate([
      { transform: `translateX(${-move}%)`, opacity: 1 },
      { transform: 'translateX(0)', opacity: 1 }
    ], timing);
  });

  const coins = [];
  const STEP = 1 / 120;
  let limit = compactCoinView.matches ? 16 : 32;
  let width = 0;
  let floor = 0;
  let letterBounds = [];
  let burstSize;
  let frame;
  let previous;
  let grab;
  let elapsed = 0;
  let remainder = 0;
  let nextDrop = .24;
  let nextReplacement = 0;
  let coinSerial = 0;
  let replacementFade;
  let introDone = false;
  let heroVisible = false;

  function coinGravity() {
    return Math.max(285, floor * .79);
  }

  function measureLetters(bounds) {
    const glyphs = Array.from(title.querySelectorAll('.hero-glyph'))
      .filter((glyph) => glyph.firstElementChild.textContent.trim());
    const labels = hero.querySelectorAll(hero.hasAttribute('data-nav-floating')
      ? '.hero-description p'
      : '.hero-description p, .nav-row .wordmark, .nav-actions');
    letterBounds = [...glyphs, ...labels]
      .map((item) => {
        const box = item.getBoundingClientRect();
        const inset = item.classList.contains('hero-glyph') ? box.height * .075 : 0;
        return {
          left: box.left - bounds.left,
          right: box.right - bounds.left,
          top: box.top - bounds.top + inset,
          bottom: box.bottom - bounds.top - inset
        };
      });
  }

  function syncCoinLimit() {
    const nextLimit = compactCoinView.matches ? 16 : 32;
    if (nextLimit === limit) return;

    limit = nextLimit;
    if (replacementFade) {
      replacementFade.outgoing.remove();
      replacementFade.incoming?.style.removeProperty('--coin-fade-opacity');
      replacementFade = undefined;
    }
    for (let i = coins.length - 1; coins.length > limit; i -= 1) {
      if (coins[i] === grab?.coin) continue;
      const [removed] = coins.splice(i, 1);
      removed.element.remove();
    }
    nextDrop = elapsed + .24;
    nextReplacement = elapsed + .95;
  }

  function measure() {
    syncCoinLimit();
    const bounds = coinLayer.getBoundingClientRect();
    const newFloor = floorRule.getBoundingClientRect().top - bounds.top;
    for (const coin of coins) {
      coin.x *= width ? bounds.width / width : 1;
      coin.radius = coin.element.offsetWidth / 2;
      if (coin !== grab?.coin && (coin.grounded || phoneCoinLane.matches)) coin.y += newFloor - floor;
      if (phoneCoinLane.matches) coin.y = Math.max(coin.radius, Math.min(newFloor - coin.radius, coin.y));
      coin.stall = undefined;
    }
    width = bounds.width;
    floor = newFloor;
    burstSize = width < 640 ? 4 : 6;
    measureLetters(bounds);
    render();
  }

  function dropCoin(openingBurst) {
    const bounds = coinLayer.getBoundingClientRect();
    measureLetters(bounds);
    const element = document.createElement('span');
    element.className = 'hero-coin';
    element.dataset.coinTone = String(coinSerial % 4);
    coinSerial += 1;
    element.textContent = 'N';
    coinLayer.append(element);
    const radius = element.offsetWidth / 2;
    const x = -radius - width * .015 - 6 - Math.random() * 8;
    const vx = Math.max(-x / .23, width * (openingBurst ? .21 + Math.random() * .29 : .13 + Math.random() * .18));
    const timeToEdge = -x / vx;
    const tablet = compactCoinView.matches && !phoneCoinLane.matches;
    const liftTime = timeToEdge + (tablet ? .065 + Math.random() * .045 : .19 + Math.random() * .09);
    const gravity = coinGravity();
    let y = floor * ((tablet ? .49 : .16) + Math.random() * .04) + (phoneCoinLane.matches ? radius : 0);
    if (tablet) {
      const copyBottom = Math.max(title.getBoundingClientRect().bottom, description.getBoundingClientRect().bottom) - bounds.top;
      const textClearance = copyBottom + radius + gravity * liftTime ** 2 / 2 + 4;
      y = Math.min(floor - radius * 2, Math.max(y, Math.min(textClearance, floor * .62)));
    }
    coins.push({
      element,
      radius,
      x,
      y,
      vx,
      vy: -gravity * liftTime,
      angle: Math.random() * Math.PI,
      spin: (Math.random() - .5) * 2.8,
      grounded: false,
      onPile: false,
      entering: true
    });
    return element;
  }

  function contain(coin) {
    const r = coin.radius;
    if (coin.entering) {
      if (coin.x < r) return;
      coin.entering = false;
    }
    if (coin.x < r || coin.x > width - r) {
      coin.x = Math.max(r, Math.min(width - r, coin.x));
      coin.vx *= -.43;
    }
    if (coin.y < r) {
      coin.y = r;
      coin.vy = Math.abs(coin.vy) * .36;
    }
    if (coin.y >= floor - r) {
      coin.y = floor - r;
      coin.vy = coin.vy > 85 ? -coin.vy * .27 : 0;
      if (!coin.grounded) {
        coin.groundedAt = elapsed;
      }
      coin.grounded = true;
      coin.vx *= elapsed - coin.groundedAt < .62 ? .984 : .954;
      const roll = Math.max(-4.2, Math.min(4.2, coin.vx / r));
      coin.spin += (roll - coin.spin) * .07;
    }
  }

  function keepOutsideHeadline(coin, bounce) {
    const r = coin.radius;
    for (const box of letterBounds) {
      const dx = coin.x - Math.max(box.left, Math.min(box.right, coin.x));
      const dy = coin.y - Math.max(box.top, Math.min(box.bottom, coin.y));
      const distance = Math.hypot(dx, dy);
      if (distance >= r) continue;

      let nx = dx / distance;
      let ny = dy / distance;
      let penetration = r - distance;
      if (distance === 0) {
        const sides = [
          [coin.x - box.left, -1, 0], [box.right - coin.x, 1, 0],
          [coin.y - box.top, 0, -1], [box.bottom - coin.y, 0, 1]
        ];
        const [depth, x, y] = sides.reduce((near, side) => side[0] < near[0] ? side : near);
        nx = x;
        ny = y;
        penetration += depth;
      }
      coin.x += nx * (penetration + .15);
      coin.y += ny * (penetration + .15);
      if (!bounce) continue;

      const impact = coin.vx * nx + coin.vy * ny;
      if (impact >= 0) continue;
      const hitsTop = ny < -.6;
      const rebound = impact < -65 ? (hitsTop ? 1.58 : 1.3) : 1;
      coin.vx -= nx * impact * rebound;
      coin.vy -= ny * impact * rebound;
      if (hitsTop) {
        coin.slideDirection ??= (coin.vx < -5 ? -1 : 1);
        if (coin.x < r * 1.5) coin.slideDirection = 1;
        if (coin.x > width - r * 1.5) coin.slideDirection = -1;
        if (impact >= -65) coin.vx += coin.slideDirection * .25;
      }
    }
  }

  function collide(first, second) {
    if (first.entering || second.entering) return;
    const dx = second.x - first.x;
    const dy = second.y - first.y;
    const distance = Math.hypot(dx, dy);
    const overlap = first.radius + second.radius - distance;
    if (overlap <= 0 || distance === 0) return;

    const nx = dx / distance;
    const ny = dy / distance;
    const firstHeld = first === grab?.coin;
    const secondHeld = second === grab?.coin;
    const firstShare = firstHeld ? 0 : secondHeld ? 1 : .5;
    const secondShare = 1 - firstShare;
    first.x -= nx * overlap * firstShare;
    first.y -= ny * overlap * firstShare;
    second.x += nx * overlap * secondShare;
    second.y += ny * overlap * secondShare;
    if (Math.abs(ny) > .6) {
      const upper = ny > 0 ? first : second;
      const lower = ny > 0 ? second : first;
      upper.rim = Math.sign(upper.x - lower.x) || 1;
      if (lower.grounded || lower.onPile) upper.onPile = true;
    }

    const approach = (first.vx - second.vx) * nx + (first.vy - second.vy) * ny;
    if (approach <= 0) return;

    const push = approach * 1.19;
    first.vx -= push * nx * firstShare;
    first.vy -= push * ny * firstShare;
    second.vx += push * nx * secondShare;
    second.vy += push * ny * secondShare;
  }

  function advance() {
    const gravity = coinGravity();
    for (const coin of coins) {
      if (coin === grab?.coin) continue;
      if (coin.rim && coin.y < floor - coin.radius * 1.4 && Math.abs(coin.vx) < 46) {
        coin.vx += coin.rim * 39 * STEP;
        const roll = Math.max(-3, Math.min(3, coin.vx / coin.radius));
        coin.spin += (roll - coin.spin) * .06;
      }
      coin.rim = 0;
      coin.vy += gravity * STEP;
      coin.x += coin.vx * STEP;
      coin.y += coin.vy * STEP;
      coin.angle += coin.spin * STEP;
      coin.spin *= .997;
      if (!coin.entering) keepOutsideHeadline(coin, true);
      contain(coin);
    }
    for (let i = 0; i < coins.length; i += 1) {
      for (let j = i + 1; j < coins.length; j += 1) collide(coins[i], coins[j]);
    }
    for (const coin of coins) {
      if (coin === grab?.coin || coin.entering) continue;
      keepOutsideHeadline(coin, false);
      coin.x = Math.max(coin.radius, Math.min(width - coin.radius, coin.x));
      coin.y = Math.max(coin.radius, Math.min(floor - coin.radius, coin.y));
      if (coin.y > floor - coin.radius * 5) {
        coin.stall = undefined;
      } else if (!coin.stall || Math.hypot(coin.x - coin.stall.x, coin.y - coin.stall.y) > coin.radius * .35) {
        coin.stall = { x: coin.x, y: coin.y, since: elapsed };
      }
    }
  }

  function render() {
    if (replacementFade) {
      const progress = Math.min(1, (elapsed - replacementFade.started) / .58);
      const opacity = progress * progress * (3 - 2 * progress);
      replacementFade.outgoing.style.setProperty('--coin-fade-opacity', String(1 - opacity));
      replacementFade.incoming?.style.setProperty('--coin-fade-opacity', String(opacity));
      if (progress === 1) {
        replacementFade.outgoing.remove();
        if (!replacementFade.incoming) dropCoin(false);
        replacementFade = undefined;
      }
    }
    for (const coin of coins) {
      const { x, y, radius, angle, element } = coin;
      element.style.transform = `translate3d(${x - radius}px, ${y - radius}px, 0) rotate(${angle}rad)`;
    }
  }

  function recycleCoin() {
    if (grab || replacementFade || elapsed < nextReplacement) return;
    const stalled = coins.find((coin) => coin.stall && elapsed - coin.stall.since >= 1.8);
    const pileDepth = phoneCoinLane.matches ? 9 : 5;
    const landed = coins.filter((coin) => (
      !coin.entering && (coin.grounded || coin.onPile) && coin.y > floor - coin.radius * pileDepth &&
      Math.abs(coin.vy) < 65 && Math.abs(coin.vx) < 95
    ));
    // Give falling coins time to land without letting one unsettled coin stop the loop.
    if (!stalled && landed.length < coins.length && elapsed < nextReplacement + 2.2) return;
    const outgoing = stalled ?? landed[Math.floor(Math.random() * landed.length)];
    if (!outgoing) return;

    coins.splice(coins.indexOf(outgoing), 1);
    outgoing.element.className = 'hero-coin-fade';
    // Compact views fade out the old coin before adding its replacement.
    const incoming = compactCoinView.matches ? null : dropCoin(false);
    replacementFade = { outgoing: outgoing.element, incoming, started: elapsed };
    nextReplacement = elapsed + .95 + Math.random() * .45;
  }

  function tick(now) {
    frame = undefined;
    previous ??= now;
    remainder += Math.min((now - previous) / 1000, .05);
    previous = now;
    while (remainder >= STEP) {
      elapsed += STEP;
      if (!replacementFade && elapsed >= nextDrop && coins.length < limit) {
        dropCoin(coins.length < burstSize);
        nextDrop += coins.length < burstSize ? .045 + Math.random() * .065 : .58 + Math.random() * .2;
        if (coins.length === limit) nextReplacement = nextDrop + .8;
      } else if (coins.length === limit) {
        recycleCoin();
      }
      advance();
      remainder -= STEP;
    }
    render();
    frame = requestAnimationFrame(tick);
  }

  function resumeSimulation() {
    if (frame !== undefined || !introDone || !heroVisible || !motion.matches || floor <= 0) return;
    previous = undefined;
    frame = requestAnimationFrame(tick);
  }

  function pauseSimulation() {
    cancelAnimationFrame(frame);
    frame = undefined;
  }

  coinLayer.addEventListener('pointerdown', (event) => {
    const coin = coins.find((item) => item.element === event.target);
    if (!coin || grab || event.button !== 0) return;
    event.preventDefault();
    coin.element.setPointerCapture(event.pointerId);
    coin.element.classList.add('is-grabbed');
    coin.vx = coin.vy = coin.spin = 0;
    coin.entering = false;
    grab = { coin, id: event.pointerId, left: event.clientX - coin.x, top: event.clientY - coin.y, time: event.timeStamp };
    measureLetters(coinLayer.getBoundingClientRect());
  });

  coinLayer.addEventListener('pointermove', (event) => {
    if (event.pointerId !== grab?.id) return;
    const { coin, left, top, time } = grab;
    const x = coin.x;
    const y = coin.y;
    const dx = Math.max(coin.radius, Math.min(width - coin.radius, event.clientX - left)) - x;
    const dy = Math.max(coin.radius, Math.min(floor - coin.radius, event.clientY - top)) - y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (coin.radius * .45)));

    for (let i = 0; i < steps; i += 1) {
      coin.x += dx / steps;
      coin.y += dy / steps;
      keepOutsideHeadline(coin, false);
      coin.x = Math.max(coin.radius, Math.min(width - coin.radius, coin.x));
      coin.y = Math.max(coin.radius, Math.min(floor - coin.radius, coin.y));
    }
    const speed = 1000 / Math.max(20, event.timeStamp - time);
    coin.vx = coin.vx * .58 + Math.max(-430, Math.min(430, (coin.x - x) * speed)) * .42;
    coin.vy = coin.vy * .58 + Math.max(-320, Math.min(320, (coin.y - y) * speed)) * .42;
    grab.time = event.timeStamp;
    render();
  });

  function releaseCoin(event) {
    if (event.pointerId !== grab?.id) return;
    const { coin, time } = grab;
    grab = undefined;
    coin.element.classList.remove('is-grabbed');
    if (event.type === 'pointercancel' || event.timeStamp - time > 85) {
      coin.vx = coin.vy = 0;
    } else {
      coin.vx *= .65;
      coin.vy *= .48;
    }
    coin.slideDirection = undefined;
    coin.stall = undefined;
    coin.grounded = false;
    coin.onPile = false;
    resumeSimulation();
  }
  coinLayer.addEventListener('pointerup', releaseCoin);
  coinLayer.addEventListener('pointercancel', releaseCoin);
  coinLayer.addEventListener('lostpointercapture', releaseCoin);

  const sizeObserver = new ResizeObserver(measure);
  sizeObserver.observe(hero);
  sizeObserver.observe(coinLayer);
  sizeObserver.observe(floorRule);
  compactCoinView.addEventListener('change', measure);
  phoneCoinLane.addEventListener('change', measure);
  measure();
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    if (heroVisible) resumeSimulation();
    else pauseSimulation();
  });
  visibilityObserver.observe(hero);
  introReady.then(() => {
    introDone = true;
    resumeSimulation();
  });
  motion.addEventListener('change', () => {
    if (motion.matches) {
      resumeSimulation();
      return;
    }
    pauseSimulation();
    grab = undefined;
    replacementFade = undefined;
    coinLayer.replaceChildren();
    coins.length = 0;
    elapsed = remainder = nextReplacement = 0;
    nextDrop = .24;
  });
})();
