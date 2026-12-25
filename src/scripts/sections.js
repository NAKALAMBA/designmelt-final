import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EDGES, meltPath, pourPath } from '../lib/melt.js';

// Everything below the work chapters. Without motion each piece simply shows its finished state.
export function startSections() {
  const context = gsap.context(() => {
    startEdges();
    startHeadlines();
    startServices();
    startProcess();
  });
  return () => {
    context.revert();
    document.querySelectorAll('[data-picture]').forEach((picture) => picture.style.removeProperty('--loose'));
    document.querySelectorAll('[data-fill]').forEach((path) => path.setAttribute('d', 'M0 0H400V300H0Z'));
    document.querySelectorAll('.step').forEach((step) => step.classList.add('lit'));
    const track = document.querySelector('.track');
    track.style.removeProperty('--run');
    track.querySelector('.run').style.strokeDasharray = 'none';
    track.querySelector('.drop').setAttribute('transform', 'translate(120 1120)');
  };
}

// Runs draw(0..1) as the trigger moves up the window.
function onProgress(trigger, start, end, draw, extra = {}) {
  const state = { p: 0 };
  draw(0);
  gsap.to(state, { p: 1, ease: 'none', onUpdate: () => draw(state.p), scrollTrigger: { trigger, start, end, scrub: 0.4, ...extra } });
}

// One section's colour runs further into the next as you scroll.
function startEdges() {
  document.querySelectorAll('[data-edge]').forEach((path) => {
    onProgress(path.ownerSVGElement, 'top 95%', 'top 25%', (p) => {
      path.setAttribute('d', meltPath({ width: 1440, y: 0, reach: 4 + p * 60, edge: EDGES[path.dataset.edge], sway: 0.2 * Math.sin(Math.PI * p) }));
    });
  });
}

function startHeadlines() {
  document.querySelectorAll('.rise').forEach((line) => {
    ScrollTrigger.create({ trigger: line, start: 'top 88%', once: true, onEnter: () => line.classList.add('risen') });
  });
}

function startServices() {
  document.querySelectorAll('[data-picture]').forEach((picture) => {
    const fill = picture.querySelector('[data-fill]');
    onProgress(picture, 'top 82%', 'top 22%', (p) => {
      picture.style.setProperty('--loose', 1 - p);
      fill?.setAttribute('d', p >= 1 ? 'M0 0H400V300H0Z' : pourPath({ width: 400, height: 300, progress: p, edge: EDGES.d, reach: 80 }));
    });
  });
}

function startProcess() {
  const track = document.querySelector('.track');
  const steps = [...track.querySelectorAll('.step')];
  const run = track.querySelector('.run');
  const drop = track.querySelector('.drop');
  const length = run.getTotalLength();
  const viewHeight = 1120;

  // The curve always heads downwards, so a height gives one point on it.
  const pointAt = (y) => {
    let low = 0;
    let high = length;
    for (let i = 0; i < 14; i += 1) {
      const middle = (low + high) / 2;
      if (run.getPointAtLength(middle).y < y) low = middle;
      else high = middle;
    }
    return [low, run.getPointAtLength(low)];
  };

  onProgress(track, 'top 62%', 'bottom 62%', (p) => {
    const [travelled, point] = pointAt(p * viewHeight);
    run.style.strokeDasharray = `${travelled} ${length}`;
    drop.setAttribute('transform', `translate(${point.x} ${point.y})`);
    track.style.setProperty('--run', p);
    const reached = track.offsetHeight * p;
    steps.forEach((step) => {
      const number = step.querySelector('.number');
      step.classList.toggle('lit', reached >= step.offsetTop + number.offsetTop + 8);
    });
  });
}
