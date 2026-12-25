import gsap from 'gsap';
import { EDGES, pourPath } from '../lib/melt.js';

const header = document.querySelector('.header');
const menu = document.querySelector('.menu');
const openButton = document.querySelector('.menu-button');
const worlds = [...document.querySelectorAll('.hero, .layer, .block, .footer')];
const still = window.matchMedia('(prefers-reduced-motion: reduce)');
let lastY = window.scrollY;

// The header wears the colours of whatever is under it. A chapter whose melt has not yet
// passed the header is marked data-pending.
export function refreshHeader() {
  const under = worlds.findLast((el) => !el.hasAttribute('data-pending') && el.getBoundingClientRect().top <= 38);
  header.dataset.world = under?.dataset.world ?? 'light';
}

function onScroll() {
  const y = window.scrollY;
  header.toggleAttribute('data-pill', y > 80);
  if (Math.abs(y - lastY) > 6) {
    header.toggleAttribute('data-away', y > lastY && y > 160);
    lastY = y;
  }
  refreshHeader();
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', refreshHeader);
onScroll();

// ---------- Full-screen menu ----------
// Opening adds a history entry, so the browser's back button closes the menu.
let goTo = null;

function openMenu() {
  menu.showModal();
  openButton.setAttribute('aria-expanded', 'true');
  history.pushState({ menu: true }, '');
  if (still.matches) return;

  const size = { width: window.innerWidth, height: window.innerHeight };
  const state = { p: 0 };
  const draw = () => {
    menu.style.clipPath = `path('${pourPath({ ...size, progress: state.p, edge: EDGES.d, reach: size.height * 0.3 })}')`;
  };
  draw();
  gsap.killTweensOf(menu.querySelectorAll('nav a, .menu-foot'));
  gsap.timeline()
    .to(state, { p: 1, duration: 0.8, ease: 'power2.inOut', onUpdate: draw, onComplete: () => { menu.style.clipPath = ''; } })
    .fromTo(menu.querySelectorAll('nav a, .menu-foot'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, stagger: 0.05, ease: 'power3.out' }, 0.3);
}

const leaveMenu = () => { if (history.state?.menu) history.back(); else closeMenu(); };

function closeMenu() {
  if (!menu.open) return;
  menu.close();
  menu.style.clipPath = '';
  openButton.setAttribute('aria-expanded', 'false');
  if (!goTo) return;
  const hash = goTo;
  goTo = null;
  // Going back restores the old scroll position, which would cancel this if it ran at once.
  setTimeout(() => {
    const target = document.querySelector(hash);
    history.pushState(null, '', hash);
    target?.scrollIntoView();
    target?.focus({ preventScroll: true });
  }, 60);
}

openButton.addEventListener('click', openMenu);
menu.querySelector('.menu-close').addEventListener('click', leaveMenu);
menu.addEventListener('cancel', (event) => { event.preventDefault(); leaveMenu(); });
menu.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link) return;
  if (link.hash && link.origin === location.origin) {
    event.preventDefault();
    goTo = link.hash;
  }
  leaveMenu();
});
window.addEventListener('popstate', closeMenu);
// Too wide for the menu now: put it away.
window.matchMedia('(min-width: 900px)').addEventListener('change', () => { if (menu.open) leaveMenu(); });
