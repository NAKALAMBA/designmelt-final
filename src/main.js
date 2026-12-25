import './styles.css';
import Lenis from 'lenis';
import { animate, inView, stagger } from 'motion';
import { createClient } from '@supabase/supabase-js';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabaseTable = import.meta.env.VITE_SUPABASE_TABLE || 'booking_requests';
const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

const topbar = document.querySelector('.topbar');
const menuToggle = document.querySelector('.menu-toggle');
const mobileNav = document.querySelector('.mobile-nav');
const bookButtons = document.querySelectorAll('.js-book-call');
const schedulerSection = document.querySelector('#scheduler');
const schedulerForm = document.querySelector('#scheduler-form');
const schedulerStatus = document.querySelector('#scheduler-status');

let lenisInstance = null;

if (!prefersReducedMotion) {
  lenisInstance = new Lenis({
    duration: 1.05,
    smoothWheel: true,
    touchMultiplier: 1.05
  });

  function raf(time) {
    lenisInstance.raf(time);
    requestAnimationFrame(raf);
  }

  requestAnimationFrame(raf);

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const targetId = link.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const target = document.querySelector(targetId);
      if (!target) return;

      event.preventDefault();
      closeMobileNav();
      lenisInstance.scrollTo(target, { offset: -70, duration: 1 });
    });
  });
}

const onScroll = () => {
  topbar?.classList.toggle('is-scrolled', window.scrollY > 16);
};

window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

function closeMobileNav() {
  mobileNav?.classList.remove('is-open');
  menuToggle?.setAttribute('aria-expanded', 'false');
  mobileNav?.setAttribute('aria-hidden', 'true');
}

menuToggle?.addEventListener('click', () => {
  const open = mobileNav?.classList.toggle('is-open');
  menuToggle.setAttribute('aria-expanded', String(Boolean(open)));
  mobileNav?.setAttribute('aria-hidden', String(!open));
});

mobileNav?.addEventListener('click', (event) => {
  if (event.target.closest('a, button')) closeMobileNav();
});

document.addEventListener('click', (event) => {
  if (!topbar?.contains(event.target)) closeMobileNav();
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !mobileNav?.classList.contains('is-open')) return;
  closeMobileNav();
  menuToggle?.focus();
});

const revealElements = document.querySelectorAll('.reveal');

if (prefersReducedMotion) {
  revealElements.forEach((element) => {
    element.style.opacity = '1';
    element.style.transform = 'none';
  });
} else {
  inView('.section, .hero, .marquee, .footer', (section) => {
    const items = section.querySelectorAll('.reveal');
    if (!items.length) return;

    animate(
      items,
      { opacity: [0, 1], transform: ['translateY(24px)', 'translateY(0px)'] },
      { duration: 0.7, delay: stagger(0.08), easing: [0.22, 1, 0.36, 1] }
    );
  }, { margin: '-10% 0px -10% 0px' });

  const floatingCards = document.querySelectorAll('.hero-card-float');
  floatingCards.forEach((card, index) => {
    animate(
      card,
      { y: [0, index % 2 === 0 ? -12 : 12, 0] },
      { duration: 4.8 + index, repeat: Infinity, easing: 'ease-in-out' }
    );
  });

  const marqueeTrack = document.querySelector('.marquee-track');
  if (marqueeTrack) {
    animate(
      marqueeTrack,
      { x: ['0%', '-50%'] },
      { duration: 28, repeat: Infinity, easing: 'linear' }
    );
  }
}

function openSchedulerForm() {
  if (!schedulerSection) return;
  closeMobileNav();

  // On narrow screens the form sits below the intro copy, so go straight to it.
  const isStacked = window.matchMedia('(max-width: 1040px)').matches;
  const target = (isStacked && document.querySelector('.scheduler-card')) || schedulerSection;
  const focusForm = () => {
    schedulerForm?.querySelector('[name="name"]')?.focus({ preventScroll: true });
  };

  if (lenisInstance) {
    lenisInstance.scrollTo(target, {
      offset: target === schedulerSection ? -70 : -90,
      duration: 1,
      onComplete: focusForm
    });
  } else {
    const top = target.getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo({ top });
    focusForm();
  }
}

bookButtons.forEach((button) => {
  button.addEventListener('click', openSchedulerForm);
});

// ---------- Booking form ----------

const WHATSAPP_URL = 'https://wa.me/918108811733';
const SEND_TIMEOUT_MS = 15000;

function localToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// Returns "+91 98765 43210", or null if this is not an Indian mobile number.
function formatIndianMobile(value) {
  const compact = value.replace(/[\s().-]/g, '');
  const match = compact.match(/^(?:\+91|0091|91|0)?([6-9]\d{9})$/);
  return match ? `+91 ${match[1].slice(0, 5)} ${match[1].slice(5)}` : null;
}

function fieldProblem(field) {
  const value = field.value.trim();

  switch (field.name) {
    case 'name':
      return value ? '' : 'Please enter your name.';
    case 'phone':
      return formatIndianMobile(value)
        ? ''
        : 'Enter a 10-digit Indian mobile number, with or without +91.';
    case 'service':
      return value ? '' : 'Please choose a service, or "Not sure yet".';
    case 'email':
      return field.validity.valid ? '' : 'Check this email address, or leave it blank.';
    case 'preferred_date':
      if (field.validity.badInput) return 'Enter a full date, or leave it blank.';
      return !value || value >= localToday() ? '' : 'Choose today or a later date.';
    default:
      return '';
  }
}

function showFieldProblem(field, problem) {
  const errorId = `${field.name}-error`;
  let error = document.getElementById(errorId);

  if (!problem) {
    error?.remove();
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
    return;
  }

  if (!error) {
    error = document.createElement('p');
    error.id = errorId;
    error.className = 'field-error';
    field.closest('label').after(error);
  }
  error.textContent = problem;
  field.setAttribute('aria-invalid', 'true');
  field.setAttribute('aria-describedby', errorId);
}

function setStatus(message, isError = false) {
  if (!schedulerStatus) return;
  schedulerStatus.textContent = message;
  schedulerStatus.classList.toggle('is-error', isError);
}

function showSendError() {
  setStatus("That didn't send. Please try again, or ", true);
  const link = document.createElement('a');
  link.href = WHATSAPP_URL;
  link.target = '_blank';
  link.rel = 'noreferrer';
  link.textContent = 'message us on WhatsApp';
  schedulerStatus?.append(link, '.');
}

function showSuccess(name) {
  const card = document.createElement('div');
  card.className = 'scheduler-card scheduler-success';
  card.tabIndex = -1;

  const message = document.createElement('p');
  message.textContent = `Thanks, ${name}. We've got your request and will message you on WhatsApp to confirm a time.`;
  card.append(message);

  schedulerForm.replaceWith(card);
  card.focus({ preventScroll: true });
  card.scrollIntoView({ block: 'center' });
}

async function sendBooking(payload) {
  if (!supabase) return new Error('Booking backend is not configured');
  try {
    // No .select(): visitors may insert rows but not read them.
    const { error } = await supabase
      .from(supabaseTable)
      .insert(payload)
      .abortSignal(AbortSignal.timeout(SEND_TIMEOUT_MS));
    return error;
  } catch (error) {
    return error;
  }
}

if (schedulerForm) {
  const fields = [...schedulerForm.elements].filter((field) => field.matches('input, select, textarea'));
  const phoneField = schedulerForm.elements.namedItem('phone');
  const submitButton = schedulerForm.querySelector('button[type="submit"]');
  const submitLabel = submitButton.textContent;
  let isSending = false;

  // Problems are shown beside each field instead of in browser popups.
  schedulerForm.noValidate = true;
  schedulerForm.elements.namedItem('preferred_date').min = localToday();

  phoneField.addEventListener('blur', () => {
    const formatted = formatIndianMobile(phoneField.value);
    if (formatted) phoneField.value = formatted;
    if (phoneField.value.trim()) showFieldProblem(phoneField, fieldProblem(phoneField));
  });

  // Once a field is marked wrong, clear the message as soon as it is fixed.
  schedulerForm.addEventListener('input', ({ target }) => {
    if (target.getAttribute('aria-invalid')) showFieldProblem(target, fieldProblem(target));
  });

  schedulerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSending) return;
    setStatus('');

    fields.forEach((field) => showFieldProblem(field, fieldProblem(field)));
    const firstInvalid = fields.find((field) => field.getAttribute('aria-invalid'));
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const data = new FormData(schedulerForm);
    const text = (key) => data.get(key)?.toString().trim() || '';

    // Bots fill the hidden field. Show the normal error rather than a false
    // success, so a real visitor is never told a lost request was received.
    if (text('hp_check')) {
      showSendError();
      return;
    }

    isSending = true;
    submitButton.disabled = true;
    submitButton.textContent = 'Sending…';

    const error = await sendBooking({
      name: text('name'),
      phone: formatIndianMobile(text('phone')),
      email: text('email') || null,
      service: text('service'),
      preferred_date: text('preferred_date') || null,
      brief: text('message') || null,
      source: 'website'
    });

    isSending = false;
    submitButton.disabled = false;
    submitButton.textContent = submitLabel;

    if (error) {
      console.error('Booking request failed:', error.message);
      showSendError();
      return;
    }
    showSuccess(text('name'));
  });
}
