import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EDGES, meltPath, pourPath } from '../lib/melt.js';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const hero = document.querySelector('.hero');
const stage = document.querySelector('.stage');
const header = document.querySelector('.header-main');
const chapter = document.querySelector('.chapter');
const layer = chapter.querySelector('.layer');
const pause = stage.querySelector('.pause');

const mm = gsap.matchMedia();
root.dataset.ready = 'true';

function setHeader(over) {
  header.dataset.world = over ? chapter.dataset.chapter : 'light';
  header.toggleAttribute('data-over', over);
}

// Very short windows (a phone on its side) get the plain, unpinned layout.
mm.add('(prefers-reduced-motion: no-preference) and (min-height: 540px)', () => {
  root.classList.add('motion');
  const cleanups = [startStage(), startChapter(), growWord()];
  return () => {
    cleanups.forEach((clean) => clean());
    root.classList.remove('motion');
  };
});

mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', startPointer);

// Without the pour, the header still changes colour once the chapter scrolls under it.
mm.add('(prefers-reduced-motion: reduce), (max-height: 539px)', () => {
  const trigger = ScrollTrigger.create({
    trigger: layer, start: 'top+=60 top', end: 'max', onToggle: ({ isActive }) => setHeader(isActive)
  });
  return () => { trigger.kill(); setHeader(false); };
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
    onUpdate: () => path.setAttribute('d', meltPath({ width: 300, y: 122, reach: state.reach, edge: EDGES.d, top: 0 }))
  });
  return () => tween.progress(1).kill();
}

// The front screen melts into the next client every 4 seconds.
function startStage() {
  const ids = ['oryn', 'colorsflare', 'after8'];
  const decks = [...stage.querySelectorAll('[data-deck]')].map((el) => ({
    el,
    slides: [...el.children],
    current: Number(el.dataset.first),
    isFront: 'front' in el.dataset
  }));
  let onScreen = true;
  let timer;

  function pour(deck, delay) {
    const from = deck.slides[deck.current];
    deck.current = (deck.current + 1) % deck.slides.length;
    const to = deck.slides[deck.current];
    const { clientWidth: width, clientHeight: height } = deck.el;
    if (!width) {
      from.hidden = true;
      to.hidden = false;
      return;
    }

    const state = { p: 0 };
    const draw = () => {
      to.style.clipPath = `path('${pourPath({ width, height, progress: state.p, edge: width > 400 ? EDGES.b : EDGES.c, reach: height * 0.3 })}')`;
    };
    from.style.zIndex = 0;
    to.style.zIndex = 1;
    draw();
    to.hidden = false;
    gsap.to(state, {
      p: 1,
      delay,
      duration: 1.1,
      ease: 'power2.inOut',
      onUpdate: () => { draw(); if (deck.isFront) drip(state.p); },
      onComplete: () => {
        from.hidden = true;
        to.style.clipPath = '';
      }
    });
  }

  // The drips under the frame pull back, then run again in the new colour.
  const drips = [...stage.querySelectorAll('[data-drips]')];
  function drip(progress) {
    const amount = 1 - 0.75 * Math.sin(Math.PI * progress);
    drips.forEach((path) => path.setAttribute('d', meltPath({
      width: Number(path.dataset.width), y: 0, reach: Number(path.dataset.reach) * amount, edge: EDGES[path.dataset.drips]
    })));
  }

  function next() {
    // Wait for the incoming picture so a melt never reveals an empty screen.
    const front = decks.find((deck) => deck.isFront);
    const upcoming = front.slides[(front.current + 1) % 3].querySelector('img');
    if (upcoming.complete && upcoming.naturalWidth) {
      // The front leads; the side phones follow once it has landed.
      decks.forEach((deck) => pour(deck, deck.isFront ? 0 : 0.9));
      const id = ids[front.current];
      stage.dataset.active = id;
      stage.querySelectorAll('[data-host]').forEach((host) => { host.hidden = host.dataset.host !== id; });
    }
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    const paused = pause.getAttribute('aria-pressed') === 'true';
    if (onScreen && !paused && !document.hidden) timer = setTimeout(next, 4000);
  }

  function togglePause() {
    const paused = pause.getAttribute('aria-pressed') !== 'true';
    pause.setAttribute('aria-pressed', String(paused));
    schedule();
  }

  // Hidden pictures do not load by themselves, so fetch them once the page has settled.
  const preload = () => {
    decks.filter((deck) => deck.el.clientWidth).forEach((deck) => deck.slides.forEach((slide) => {
      const img = slide.matches('img') ? slide : slide.querySelector('img');
      img.loading = 'eager';
    }));
  };
  if (document.readyState === 'complete') preload();
  else window.addEventListener('load', preload, { once: true });

  const setVisible = (visible) => {
    if (visible === onScreen) return;
    onScreen = visible;
    schedule();
  };
  const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
  observer.observe(stage);
  const onCover = ({ detail }) => setVisible(!detail);
  stage.addEventListener('covered', onCover);
  pause.addEventListener('click', togglePause);
  document.addEventListener('visibilitychange', schedule);
  schedule();

  return () => {
    clearTimeout(timer);
    observer.disconnect();
    stage.removeEventListener('covered', onCover);
    pause.removeEventListener('click', togglePause);
    document.removeEventListener('visibilitychange', schedule);
  };
}

// Oryn's blue pours over the held hero, then its page scrolls inside the frame.
function startChapter() {
  const strip = layer.querySelector('.strip');
  const screen = layer.querySelector('.screen');
  let width, height, poured = 0, covered = false;

  function measure() {
    width = layer.clientWidth;
    height = layer.clientHeight;
    // Hold the hero by its bottom edge, whatever its height.
    hero.style.position = 'sticky';
    hero.style.top = `${Math.min(0, height - hero.offsetHeight)}px`;
  }

  function drawPour(progress) {
    poured = progress;
    const edge = width < 768 ? EDGES.d : EDGES.a;
    layer.style.clipPath = progress >= 1
      ? 'none'
      : `path('${pourPath({ width, height, progress, edge, reach: height * 0.34 })}')`;
    // By now the flat part of the melt has passed the header, so the swap cannot be seen.
    setHeader(progress > 0.7);
    if (covered !== progress > 0.7) {
      covered = progress > 0.7;
      stage.dispatchEvent(new CustomEvent('covered', { detail: covered }));
    }
  }

  // Worked out from the file's stated size, because the image loads only after the first scroll.
  function stripTravel() {
    const file = width < 768 ? strip.parentElement.querySelector('source') : strip;
    const ratio = file.getAttribute('height') / file.getAttribute('width');
    return screen.clientHeight - screen.clientWidth * ratio;
  }

  measure();
  const state = { p: 0 };
  const pourTween = gsap.to(state, {
    p: 1,
    ease: 'none',
    onUpdate: () => drawPour(state.p),
    scrollTrigger: {
      trigger: chapter, start: 'top top', end: () => `+=${height}`, scrub: 0.4,
      invalidateOnRefresh: true, onRefreshInit: measure, onRefresh: () => drawPour(state.p)
    }
  });

  const scenes = [
    gsap.fromTo(layer, { '--undrawn': 1 }, {
      '--undrawn': 0, ease: 'none',
      scrollTrigger: { trigger: chapter, start: () => `top+=${height * 0.5} top`, end: () => `+=${height * 0.8}`, scrub: 0.4 }
    }),
    // Hold on the client's opening screen until the melt has landed.
    gsap.to(strip, {
      y: stripTravel, ease: 'none',
      scrollTrigger: { trigger: chapter, start: () => `top+=${height} top`, end: 'bottom bottom', scrub: 0.4, invalidateOnRefresh: true }
    })
  ];

  const onFirstScroll = () => { root.dataset.scrolled = 'true'; };
  if (window.scrollY > 0) onFirstScroll();
  else window.addEventListener('scroll', onFirstScroll, { once: true, passive: true });

  // Keyboard focus must never land on something hidden under, or not yet revealed by, the melt.
  const toHero = () => { if (poured > 0.15) window.scrollTo({ top: 0, behavior: 'instant' }); };
  const toChapter = () => {
    if (poured < 0.98) window.scrollTo({ top: chapter.offsetTop + height, behavior: 'instant' });
  };
  hero.addEventListener('focusin', toHero);
  layer.addEventListener('focusin', toChapter);

  return () => {
    window.removeEventListener('scroll', onFirstScroll);
    hero.removeEventListener('focusin', toHero);
    layer.removeEventListener('focusin', toChapter);
    pourTween.scrollTrigger?.kill();
    scenes.forEach((scene) => scene.scrollTrigger?.kill());
    layer.style.clipPath = '';
    hero.style.position = hero.style.top = '';
    setHeader(false);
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
