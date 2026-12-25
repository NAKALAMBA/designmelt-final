import gsap from 'gsap';
import { enquiryLink, formatIndianMobile } from '../lib/enquiry.js';
import { EDGES, pourPath } from '../lib/melt.js';
import { MOODS } from '../lib/services.js';

const form = document.querySelector('#booking');
const steps = [...form.querySelectorAll('[data-step]')];
const progress = form.querySelector('.progress');
const progressText = progress.querySelector('p');
const level = progress.querySelector('.level');
const error = form.querySelector('.error');
const [back, next, send] = ['.back', '.next', '.send'].map((selector) => form.querySelector(selector));
const done = document.querySelector('.done');
const { name: nameField, phone: phoneField } = { name: form.elements.namedItem('name'), phone: form.elements.namedItem('phone') };
let current = 0;

// Without this script the form shows every field at once.
form.noValidate = true;
progress.hidden = false;
show(0);

function show(index, moveFocus = false) {
  current = index;
  steps.forEach((step, i) => { step.hidden = i !== index; });
  back.hidden = index === 0;
  next.hidden = index === steps.length - 1;
  send.hidden = index !== steps.length - 1;
  progressText.textContent = `Step ${index + 1} of ${steps.length}`;
  level.style.transform = `translateY(${100 - ((index + 1) / steps.length) * 100}%)`;
  error.textContent = '';
  if (moveFocus) steps[index].querySelector('legend').focus({ preventScroll: true });
}

// Returns the first field to fix, if any.
function check(index) {
  let problem = null;
  if (index === 0 && !form.elements.namedItem('service').value) {
    problem = [steps[0].querySelector('input'), 'Please choose one, or "Not sure yet".'];
  }
  if (index === 2) {
    const badName = !nameField.value.trim();
    const badPhone = !formatIndianMobile(phoneField.value);
    [[nameField, badName], [phoneField, badPhone]].forEach(([field, bad]) => {
      if (bad) field.setAttribute('aria-invalid', 'true');
      else field.removeAttribute('aria-invalid');
    });
    if (badName) problem = [nameField, 'Please enter your name.'];
    else if (badPhone) problem = [phoneField, 'Enter a 10-digit Indian mobile number, with or without +91.'];
  }
  error.textContent = problem?.[1] ?? '';
  problem?.[0].focus();
  return !problem;
}

const goNext = () => { if (check(current)) show(current + 1, true); };
next.addEventListener('click', goNext);
back.addEventListener('click', () => show(current - 1, true));
[nameField, phoneField].forEach((field) => field.addEventListener('input', () => {
  if (!field.hasAttribute('aria-invalid')) return;
  field.removeAttribute('aria-invalid');
  error.textContent = '';
}));
phoneField.addEventListener('blur', () => { phoneField.value = formatIndianMobile(phoneField.value) ?? phoneField.value; });

form.addEventListener('submit', (event) => {
  event.preventDefault();
  // Enter in an earlier step means "next".
  if (current < steps.length - 1) { goNext(); return; }
  if (!check(current)) return;

  const data = new FormData(form);
  const text = (key) => data.get(key)?.toString().trim() ?? '';
  const url = enquiryLink([
    ['Name', text('name')],
    ['WhatsApp', formatIndianMobile(text('phone'))],
    ['I need', text('service')],
    ['It should feel', text('mood')],
    ['Notes', text('text')]
  ]);
  showDone(text('name'), url);
  const opened = window.open(url, '_blank');
  if (opened) opened.opener = null;
  else window.location.href = url;
});

// ---------- Mood: the card melts into the chosen colours ----------
const card = document.querySelector('.card');
const pour = card.querySelector('.pour');
let mood = null;
let melting = null;

function wear({ bg, ink, accent, onAccent, field, error: errorColour }) {
  Object.entries({ bg, ink, accent, 'on-accent': onAccent, field, error: errorColour })
    .forEach(([key, value]) => card.style.setProperty(`--${key}`, value));
}

function setMood(next) {
  if (next === mood) return;
  // Picked again mid-melt: finish the last one at once and pour the latest.
  melting?.progress(1).kill();
  mood = next;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { wear(next); return; }

  const { clientWidth: width, clientHeight: height } = card;
  const state = { p: 0 };
  let worn = false;
  const draw = () => {
    pour.style.clipPath = `path('${pourPath({ width, height, progress: state.p, edge: EDGES.d, reach: height * 0.3 })}')`;
    // The words change colour once the melt is well under way.
    if (!worn && state.p >= 0.4) { worn = true; wear(next); }
  };
  card.style.setProperty('--card', getComputedStyle(card).backgroundColor);
  pour.style.background = next.bg;
  draw();
  pour.hidden = false;
  melting = gsap.to(state, {
    p: 1, duration: 0.7, ease: 'power2.inOut', onUpdate: draw,
    onComplete: () => { pour.hidden = true; card.style.removeProperty('--card'); melting = null; }
  });
}

form.addEventListener('change', ({ target }) => {
  if (target.name === 'mood') setMood(MOODS.find(({ name }) => name === target.value));
});
// Some browsers keep the choice when the page is reloaded.
const kept = MOODS.find(({ name }) => name === form.elements.namedItem('mood').value);
if (kept) { mood = kept; wear(kept); }

// We cannot see whether the message was sent, so say what is left to do.
function showDone(name, url) {
  done.querySelector('.done-title').textContent = `Almost there, ${name}.`;
  done.querySelector('.reopen').href = url;
  done.hidden = false;
  form.inert = true;
  done.focus({ preventScroll: true });
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const { clientWidth: width, clientHeight: height } = done;
  const state = { p: 0 };
  const draw = () => {
    done.style.clipPath = `path('${pourPath({ width, height, progress: state.p, edge: EDGES.d, reach: height * 0.3 })}')`;
  };
  draw();
  gsap.to(state, { p: 1, duration: 0.9, ease: 'power2.inOut', onUpdate: draw, onComplete: () => { done.style.clipPath = ''; } });
}

done.querySelector('.edit').addEventListener('click', () => {
  done.hidden = true;
  form.inert = false;
  show(steps.length - 1, true);
});

// A service's button opens the form with that service already chosen.
document.querySelectorAll('[data-service]').forEach((link) => {
  link.addEventListener('click', () => {
    if (!done.hidden) return;
    form.elements.namedItem('service').value = link.dataset.service;
    show(0);
  });
});
