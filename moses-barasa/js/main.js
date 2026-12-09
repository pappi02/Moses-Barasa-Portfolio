(function () {
  'use strict';

  const header = document.getElementById('header');
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(min-width: 860px)');

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ── Header scroll state ── */
  function onScroll() {
    header.classList.toggle('is-scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ── Mobile navigation ── */
  function isMenuOpen() {
    return navMenu.classList.contains('is-open');
  }
  function openMenu() {
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Close menu');
    navMenu.classList.add('is-open');
    document.body.classList.add('no-scroll');
    navMenu.querySelector('a').focus();
  }
  function closeMenu(returnFocus) {
    if (!isMenuOpen()) return;
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
    navMenu.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    if (returnFocus) navToggle.focus();
  }
  navToggle.addEventListener('click', () => {
    if (isMenuOpen()) closeMenu(true); else openMenu();
  });
  navMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => closeMenu(false));
  });
  desktop.addEventListener('change', (e) => { if (e.matches) closeMenu(false); });

  /* ── Smooth scroll for anchors (respects reduced motion) ── */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const id = this.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      if (id === '#main' || id === '#top') {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
      history.replaceState(null, '', id);
    });
  });

  /* ── Reveal on scroll ── */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(el => revealObserver.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-visible'));
  }

  /* ── Lightbox ── */
  function largestSrc(figure) {
    const source = figure.querySelector('source[srcset]');
    if (source) {
      const candidates = source.getAttribute('srcset').split(',').map(s => s.trim().split(/\s+/)[0]);
      const best = candidates[candidates.length - 1];
      if (best) return best;
    }
    const img = figure.querySelector('img');
    return img ? img.getAttribute('src') : '';
  }

  const items = Array.from(document.querySelectorAll('.gallery-item'));
  const images = items.map(el => {
    const img = el.querySelector('img');
    return {
      el,
      src: largestSrc(el),
      alt: img ? img.getAttribute('alt') : '',
      caption: el.dataset.caption || ''
    };
  }).filter(item => item.src);

  let currentIndex = -1;
  let closeTimer = null;
  let touchStartX = 0;
  let touchStartY = 0;

  function show(index) {
    const n = images.length;
    currentIndex = (index + n) % n;
    const item = images[currentIndex];
    lightboxImg.src = item.src;
    lightboxImg.alt = item.alt;
    lightboxCaption.textContent = item.caption + '  ·  ' + (currentIndex + 1) + ' / ' + n;
    // Warm the neighbours so arrows feel instant.
    [currentIndex - 1, currentIndex + 1].forEach(i => {
      const pre = new Image();
      pre.src = images[(i + n) % n].src;
    });
  }

  function openLightbox(index) {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    show(index);
    lightbox.hidden = false;
    requestAnimationFrame(() => lightbox.classList.add('is-active'));
    document.body.classList.add('no-scroll');
    lightboxClose.focus();
  }

  function closeLightbox() {
    if (lightbox.hidden) return;
    lightbox.classList.remove('is-active');
    const returnTo = images[currentIndex] && images[currentIndex].el;
    closeTimer = setTimeout(() => {
      lightbox.hidden = true;
      lightboxImg.src = 'data:,';
      lightboxImg.alt = '';
      document.body.classList.remove('no-scroll');
      closeTimer = null;
    }, reduceMotion.matches ? 0 : 350);
    if (returnTo) returnTo.focus({ preventScroll: true });
  }

  images.forEach((item, idx) => {
    item.el.setAttribute('role', 'button');
    item.el.setAttribute('tabindex', '0');
    item.el.setAttribute('aria-label', 'View larger: ' + (item.caption || item.alt));
    item.el.addEventListener('click', () => openLightbox(idx));
    item.el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(idx);
      }
    });
  });

  lightboxClose.addEventListener('click', closeLightbox);
  lightboxPrev.addEventListener('click', () => show(currentIndex - 1));
  lightboxNext.addEventListener('click', () => show(currentIndex + 1));
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target.classList.contains('lightbox-stage')) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.hidden) {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') show(currentIndex - 1);
      else if (e.key === 'ArrowRight') show(currentIndex + 1);
      else if (e.key === 'Tab') {
        const focusables = lightbox.querySelectorAll('button');
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    if (e.key === 'Escape' && isMenuOpen()) closeMenu(true);
  });

  /* Touch swipe: horizontal only, so vertical drags don't flip images */
  lightbox.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
    touchStartY = e.changedTouches[0].clientY;
  }, { passive: true });
  lightbox.addEventListener('touchend', (e) => {
    const dx = touchStartX - e.changedTouches[0].clientX;
    const dy = touchStartY - e.changedTouches[0].clientY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      show(currentIndex + (dx > 0 ? 1 : -1));
    } else if (dy < -80 && Math.abs(dy) > Math.abs(dx)) {
      closeLightbox();
    }
  }, { passive: true });
})();
