import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EDGES, meltPath, pourPath } from '../lib/melt.js';

gsap.registerPlugin(ScrollTrigger);
// Keep real time on slow devices. By default GSAP slows its clock when frames are far apart.
gsap.ticker.lagSmoothing(0);

const root = document.documentElement;
const hero = document.querySelector('.hero');
const stage = document.querySelector('.stage');
const header = document.querySelector('.header-main');
const chapters = [...document.querySelectorAll('.chapter')].map((el) => ({
  el,
  id: el.dataset.chapter,
  layer: el.querySelector('.layer'),
  poured: 0
}));
const pause = stage.querySelector('.pause');

const mm = gsap.matchMedia();
root.dataset.ready = 'true';

function setHeader(world, over) {
  header.dataset.world = world;
  header.toggleAttribute('data-over', over);
}

// Very short windows (a phone on its side) get the plain, unpinned layout.
mm.add('(prefers-reduced-motion: no-preference) and (min-height: 540px)', () => {
  root.classList.add('motion');
  const cleanups = [startStage(), startChapters(), growWord()];
  return () => {
    cleanups.forEach((clean) => clean());
    root.classList.remove('motion');
  };
});

mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', startPointer);

// Without the pour, the header still changes colour once the chapter scrolls under it.
mm.add('(prefers-reduced-motion: reduce), (max-height: 539px)', () => {
  const triggers = chapters.map(({ el }) => ScrollTrigger.create({
    trigger: el,
    start: 'top+=60 top',
    end: () => ScrollTrigger.maxScroll(window) + 1,
    onToggle: updateHeader
  }));
  function updateHeader() {
    const top = triggers.findLastIndex((trigger) => trigger.isActive);
    setHeader(chapters[top]?.id ?? 'light', top >= 0);
  }
  return () => { triggers.forEach((trigger) => trigger.kill()); setHeader('light', false); };
});

// The orange behind "melt." runs down once per visit. The word stays readable throughout.
function growWord() {
  const path = document.querySelector('.word-melt path');
  let seen = true;
  try {
    seen = sessionStorage.getItem('melted') === '1';
    sessionStorage.setItem('melted', '1');
  } catch { /* storage blocked: skip the intro */ }
  if (seen) return () => {};

  const state = { reach: 0 };
  const tween = gsap.to(state, {
    reach: 66,
    duration: 0.9,
    ease: 'power2.inOut',
    onUpdate: () => path.setAttribute('d', meltPath({ width: 300, y: 122, reach: state.reach, edge: EDGES.d, blob: true }))
  });
  return () => tween.progress(1).kill();
}

const MELT = 1.2;
const HOLD = 5;

// One timeline per change drives the pictures, address, label and drips together. The next
// timeline is only built when this one ends, so two melts can never overlap.
function startStage() {
  const ids = chapters.map(({ id }) => id);
  const colours = { oryn: '#0c367b', colorsflare: '#1f3160', after8: '#0b0908' };
  const decks = [...stage.querySelectorAll('[data-deck]')].map((el) => ({
    el,
    slides: [...el.children],
    offset: Number(el.dataset.first)
  }));
  const front = decks.find(({ el }) => 'front' in el.dataset);
  const sides = decks.filter((deck) => deck !== front);
  const tags = [...stage.querySelectorAll('[data-tag]')];
  const names = tags.map((tag) => tag.textContent);
  const hosts = [...stage.querySelectorAll('[data-host]')];
  const drips = [...stage.querySelectorAll('[data-drips]')];
  let active = ids.indexOf(stage.dataset.active);
  let timeline = null;
  let holdUntil = 0;
  let userPaused = pause.getAttribute('aria-pressed') === 'true';
  let onScreen = true;
  let covered = false;

  const allowed = () => onScreen && !covered && !userPaused && !document.hidden;

  // Draws one deck partway from slide `from` to the one after it.
  function drawDeck({ el, slides, offset }, from, progress) {
    const old = (from + offset) % slides.length;
    const next = (old + 1) % slides.length;
    slides.forEach((slide, i) => {
      slide.hidden = !((i === old && progress < 1) || (i === next && progress > 0));
      slide.style.zIndex = i === next ? 1 : 0;
      slide.style.clipPath = '';
    });
    const shown = progress < 0.5 ? old : next;
    tags[offset].textContent = names[shown];
    tags[offset].dataset.world = ids[shown];
    const { clientWidth: width, clientHeight: height } = el;
    if (progress > 0 && progress < 1 && width) {
      const edge = width > 400 ? EDGES.b : EDGES.c;
      slides[next].style.clipPath = `path('${pourPath({ width, height, progress, edge, reach: height * 0.3 })}')`;
    }
  }

  // Everything the front screen controls, worked out from one number.
  function drawFront(from, progress) {
    const to = (from + 1) % ids.length;
    const id = ids[progress < 0.5 ? from : to];
    drawDeck(front, from, progress);
    stage.dataset.active = id;
    hosts.forEach((host) => { host.hidden = host.dataset.host !== id; });
    const amount = 1 - 0.75 * Math.sin(Math.PI * progress);
    const colour = gsap.utils.interpolate(colours[ids[from]], colours[ids[to]], progress);
    drips.forEach((path) => {
      path.style.fill = colour;
      path.setAttribute('d', meltPath({
        width: Number(path.dataset.width), y: 0, reach: Number(path.dataset.reach) * amount, edge: EDGES[path.dataset.drips]
      }));
    });
  }

  function step(hold) {
    const from = active;
    const state = { front: 0, sides: 0 };
    holdUntil = hold;
    timeline = gsap.timeline({
      onComplete: () => {
        active = (from + 1) % ids.length;
        timeline = null;
        // The side phones finish after the front, so that time counts towards the hold.
        if (allowed()) step(HOLD - MELT * 0.75);
      }
    });
    timeline
      .to(state, { front: 1, duration: MELT, ease: 'power2.inOut', onUpdate: () => drawFront(from, state.front) }, hold)
      .to(state, { sides: 1, duration: MELT, ease: 'power2.inOut', onUpdate: () => sides.forEach((deck) => drawDeck(deck, from, state.sides)) }, hold + MELT * 0.75)
      // Wait here if the next picture has not arrived, so a melt never shows an empty screen.
      .call(waitForPicture, [from], Math.max(0, hold - 0.05));
  }

  function waitForPicture(from) {
    const image = front.slides[(from + 1) % ids.length].querySelector('img');
    if (image.complete && image.naturalWidth) return;
    timeline.pause();
    image.addEventListener('load', update, { once: true });
  }

  // During a hold, stop at once. During a melt, let it finish: onComplete will not start another.
  function update() {
    if (allowed()) {
      if (timeline) timeline.play();
      else step(HOLD);
    } else if (timeline && timeline.time() < holdUntil) {
      timeline.pause();
    }
  }

  function togglePause() {
    userPaused = !userPaused;
    pause.setAttribute('aria-pressed', String(userPaused));
    update();
  }

  // Hidden pictures do not load by themselves, so fetch them once the page has settled.
  const preload = () => {
    decks.filter(({ el }) => el.clientWidth).forEach(({ el }) => {
      el.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
    });
  };
  if (document.readyState === 'complete') preload();
  else window.addEventListener('load', preload, { once: true });

  const observer = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update(); });
  observer.observe(stage);
  const onCover = ({ detail }) => { covered = detail; update(); };
  stage.addEventListener('covered', onCover);
  pause.addEventListener('click', togglePause);
  document.addEventListener('visibilitychange', update);
  update();

  return () => {
    observer.disconnect();
    stage.removeEventListener('covered', onCover);
    pause.removeEventListener('click', togglePause);
    document.removeEventListener('visibilitychange', update);
    timeline?.progress(1, true).kill();
    decks.forEach((deck) => drawDeck(deck, active, 0));
    drawFront(active, 0);
  };
}

// Each client's colour pours over the screen before it. Only once that is complete does the
// chapter's content arrive, and then its page scrolls inside the frame.
function startChapters() {
  let width;
  let height;

  function measure() {
    width = chapters[0].layer.clientWidth;
    height = chapters[0].layer.clientHeight;
    // Hold the hero by its bottom edge, whatever its height.
    hero.style.position = 'sticky';
    hero.style.top = `${Math.min(0, height - hero.offsetHeight)}px`;
  }
  measure();

  // While a melt is running, the header under it shows the old world and the copy inside it
  // shows the new one. Afterwards the real header takes over on top.
  function updateHeader() {
    const top = chapters.findLastIndex(({ poured }) => poured > 0);
    if (top < 0) setHeader('light', false);
    else if (chapters[top].poured > 0.7) setHeader(chapters[top].id, true);
    else setHeader(chapters[top - 1]?.id ?? 'light', false);
    chapters.forEach(({ layer }, i) => layer.toggleAttribute('data-live', i === top && chapters[top].poured === 1));
  }

  // A chapter is open from when its content has arrived until the next melt starts.
  const openRange = (i) => {
    const top = chapters[i].el.getBoundingClientRect().top + window.scrollY;
    const next = chapters[i + 1]?.el.getBoundingClientRect().top + window.scrollY;
    return [top + height * 1.45, Number.isNaN(next) ? Infinity : next];
  };

  const scenes = chapters.map((chapter, i) => {
    const { el, layer } = chapter;
    const strip = layer.querySelector('.strip');
    const screen = layer.querySelector('.screen');
    const isLast = i === chapters.length - 1;
    const scroll = () => el.offsetHeight - height * (isLast ? 1 : 2);
    const edges = [EDGES.a, EDGES.b, [...EDGES.a].reverse()];
    const state = { p: 0 };

    function drawPour() {
      chapter.poured = state.p;
      const edge = width < 768 ? [EDGES.d, EDGES.c][i % 2] : edges[i % 3];
      if (state.p <= 0) layer.style.clipPath = '';
      else if (state.p >= 1) layer.style.clipPath = 'none';
      else layer.style.clipPath = `path('${pourPath({ width, height, progress: state.p, edge, reach: height * 0.34 })}')`;
      updateHeader();
      const isCovered = state.p > 0;
      if (i === 0 && stage.hasAttribute('data-covered') !== isCovered) {
        stage.toggleAttribute('data-covered', isCovered);
        stage.dispatchEvent(new CustomEvent('covered', { detail: isCovered }));
      }
    }

    // Worked out from the file's stated size, because the image loads only after the first scroll.
    function stripTravel() {
      const file = width < 768 ? strip.parentElement.querySelector('source') : strip;
      const ratio = file.getAttribute('height') / file.getAttribute('width');
      return screen.clientHeight - screen.clientWidth * ratio;
    }

    // One timeline, so however fast someone scrolls, the content waits for the colour.
    // Durations are in screen heights of scrolling.
    const total = scroll() / height;
    return gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: el, start: 'top top', end: () => `+=${scroll()}`, scrub: 0.4,
        invalidateOnRefresh: true, onRefreshInit: measure, onRefresh: drawPour
      }
    })
      .to(state, { p: 1, duration: 1, onUpdate: drawPour }, 0)
      .fromTo(layer.querySelectorAll('.art, .content'), { opacity: 0 }, { opacity: 1, duration: 0.15 }, 1)
      .fromTo(layer.querySelector('h2'), { yPercent: 45 }, { yPercent: 0, duration: 0.35, ease: 'power2.out' }, 1)
      .fromTo(layer.querySelector('.device'), { y: () => height * 0.3 }, { y: 0, duration: 0.42, ease: 'power2.out' }, 1)
      .fromTo(layer.querySelector('.copy'), { y: 50 }, { y: 0, duration: 0.42, ease: 'power2.out' }, 1)
      .fromTo(layer, { '--undrawn': 1 }, { '--undrawn': 0, duration: 0.7 }, 1)
      .to(strip, { y: stripTravel, duration: total - 1.5 }, 1.5);
  });

  const onFirstScroll = () => { root.dataset.scrolled = 'true'; };
  if (window.scrollY > 0) onFirstScroll();
  else window.addEventListener('scroll', onFirstScroll, { once: true, passive: true });

  // Keyboard focus must never land on something under a melt, or not yet revealed by one.
  const toHero = () => {
    if (chapters[0].poured > 0) window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const onFocus = chapters.map((_, i) => () => {
    const [from, to] = openRange(i);
    if (window.scrollY < from - 2 || window.scrollY > to) window.scrollTo({ top: from, behavior: 'instant' });
  });
  hero.addEventListener('focusin', toHero);
  chapters.forEach(({ layer }, i) => layer.addEventListener('focusin', onFocus[i]));

  return () => {
    window.removeEventListener('scroll', onFirstScroll);
    hero.removeEventListener('focusin', toHero);
    chapters.forEach((chapter, i) => {
      chapter.layer.removeEventListener('focusin', onFocus[i]);
      chapter.layer.removeAttribute('data-live');
      chapter.layer.style.clipPath = '';
      chapter.poured = 0;
    });
    scenes.forEach((scene) => { scene.scrollTrigger?.kill(); scene.revert(); });
    stage.removeAttribute('data-covered');
    hero.style.position = hero.style.top = '';
    setHeader('light', false);
  };
}

function startPointer() {
  const buttons = [...document.querySelectorAll('.button')];
  const cleanups = buttons.map((button) => {
    const enter = (event) => {
      const box = button.getBoundingClientRect();
      button.style.setProperty('--x', `${event.clientX - box.left}px`);
      button.style.setProperty('--y', `${event.clientY - box.top}px`);
    };
    const move = (event) => {
      const box = button.getBoundingClientRect();
      const x = ((event.clientX - box.left) / box.width - 0.5) * 12;
      const y = ((event.clientY - box.top) / box.height - 0.5) * 12;
      button.style.translate = `${x}px ${y}px`;
    };
    const leave = () => { button.style.translate = ''; };
    button.addEventListener('pointerenter', enter);
    if ('magnetic' in button.dataset) {
      button.addEventListener('pointermove', move);
      button.addEventListener('pointerleave', leave);
    }
    return () => {
      button.removeEventListener('pointerenter', enter);
      button.removeEventListener('pointermove', move);
      button.removeEventListener('pointerleave', leave);
    };
  });

  const depths = [['.front', 5], ['.side-left', 12], ['.side-right', -12]].map(([selector, depth]) => ({
    depth,
    x: gsap.quickTo(selector, 'x', { duration: 0.6, ease: 'power3' }),
    y: gsap.quickTo(selector, 'y', { duration: 0.6, ease: 'power3' })
  }));
  const shift = (event) => {
    const x = event.clientX / window.innerWidth * 2 - 1;
    const y = event.clientY / window.innerHeight * 2 - 1;
    depths.forEach((frame) => { frame.x(x * frame.depth); frame.y(y * Math.abs(frame.depth)); });
  };
  hero.addEventListener('pointermove', shift);

  return () => {
    cleanups.forEach((clean) => clean());
    hero.removeEventListener('pointermove', shift);
  };
}
