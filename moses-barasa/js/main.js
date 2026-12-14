(function () {
  'use strict';


  var header = document.getElementById('header');
  var scrollBar = document.getElementById('scrollBar');
  var navToggle = document.getElementById('navToggle');
  var navMenu = document.getElementById('navMenu');
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxCaption = document.getElementById('lightboxCaption');
  var lightboxClose = document.getElementById('lightboxClose');
  var lightboxPrev = document.getElementById('lightboxPrev');
  var lightboxNext = document.getElementById('lightboxNext');
  var dock = document.querySelector('.dock');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var desktop = window.matchMedia('(min-width: 900px)');

  function focusWhenReady(el) {
    if (!el) return;
    var tries = 0;
    function attempt() {
      el.focus();
      if (document.activeElement === el || tries >= 20) return;
      tries += 1;
      window.requestAnimationFrame(attempt);
    }
    window.setTimeout(attempt, 50);
  }

  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ── Scroll state: header, progress bar, dock ── */
  var ticking = false;

  function onScrollFrame() {
    var y = window.scrollY || window.pageYOffset;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;

    if (header) header.classList.toggle('is-scrolled', y > 12);

    if (scrollBar) {
      var ratio = max > 0 ? Math.min(y / max, 1) : 0;
      scrollBar.style.width = (ratio * 100).toFixed(2) + '%';
    }

    if (dock && !desktop.matches) {
      var nearEnd = max - y < 260;
      var nearTop = y < 280;
      dock.classList.toggle('is-hidden', nearTop || nearEnd);
    }

    ticking = false;
  }

  function requestScrollFrame() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(onScrollFrame);
  }

  window.addEventListener('scroll', requestScrollFrame, { passive: true });
  window.addEventListener('resize', requestScrollFrame, { passive: true });
  onScrollFrame();

  /* ── Mobile navigation ── */
  function isMenuOpen() {
    return !!(navMenu && navMenu.classList.contains('is-open'));
  }

  var menuInertTargets = [document.querySelector('.skip-link'), document.querySelector('main'), document.querySelector('footer'), document.querySelector('.dock')];

  function openMenu() {
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Close menu');
    navMenu.classList.add('is-open');
    document.body.classList.add('no-scroll');
    setInert(menuInertTargets, true);
    var first = navMenu.querySelector('a');
    if (first) {
      navToggle.blur();
      focusWhenReady(first);
    }
  }

  function closeMenu(returnFocus) {
    if (!isMenuOpen()) return;
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
    navMenu.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    setInert(menuInertTargets, false);
    if (returnFocus) navToggle.focus();
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', function () {
      if (isMenuOpen()) closeMenu(true);
      else openMenu();
    });

    Array.prototype.forEach.call(navMenu.querySelectorAll('a'), function (link) {
      link.addEventListener('click', function () { closeMenu(false); });
    });

    desktop.addEventListener('change', function (e) {
      if (e.matches) closeMenu(false);
    });
  }

  /* ── Smooth scroll for in-page anchors ── */
  Array.prototype.forEach.call(document.querySelectorAll('a[href^="#"]'), function (anchor) {
    anchor.addEventListener('click', function (e) {
      var id = anchor.getAttribute('href');
      if (!id || id === '#') return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({
        behavior: reduceMotion.matches ? 'auto' : 'smooth',
        block: 'start'
      });
      if (id === '#main' || id === '#top') {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
      history.replaceState(null, '', id);
    });
  });

  /* ── Active section in the nav ── */
  var navLinks = navMenu ? Array.prototype.slice.call(navMenu.querySelectorAll('a[href^="#"]')) : [];
  var sections = navLinks.map(function (link) {
    return document.querySelector(link.getAttribute('href'));
  }).filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          var active = link.getAttribute('href') === '#' + entry.target.id;
          link.classList.toggle('is-active', active);
          if (active) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach(function (section) { spy.observe(section); });
  }

  /* ── Reveal on scroll, with a small stagger per section ── */
  var reveals = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

    Array.prototype.forEach.call(reveals, function (el, index) {
      var parent = el.parentElement;
      var siblings = parent ? parent.querySelectorAll('.reveal') : [];
      var order = Array.prototype.indexOf.call(siblings, el);
      el.style.setProperty('--reveal-delay', Math.min(order, 4) * 70 + 'ms');
      revealObserver.observe(el);
    });
  } else {
    Array.prototype.forEach.call(reveals, function (el) {
      el.classList.add('is-visible');
    });
  }

  /* ── Lightbox ── */
  function largestSrc(figure) {
    var source = figure.querySelector('source[srcset]');
    if (source) {
      var candidates = source.getAttribute('srcset').split(',').map(function (s) {
        return s.trim().split(/\s+/)[0];
      });
      var best = candidates[candidates.length - 1];
      if (best) return best;
    }
    var img = figure.querySelector('img');
    return img ? img.getAttribute('src') : '';
  }

  var allItems = Array.prototype.slice.call(document.querySelectorAll('.gallery-item'));
  var images = [];

  function buildImages() {
    images = allItems
      .filter(function (el) { return !el.classList.contains('is-filtered-out'); })
      .map(function (el) {
        var img = el.querySelector('img');
        return {
          el: el,
          src: largestSrc(el),
          alt: img ? img.getAttribute('alt') : '',
          caption: el.dataset.caption || ''
        };
      })
      .filter(function (item) { return item.src; });
  }

  function indexForEl(el) {
    for (var i = 0; i < images.length; i++) {
      if (images[i].el === el) return i;
    }
    return -1;
  }

  buildImages();

  var currentIndex = -1;
  var closeTimer = null;
  var touchStartX = 0;
  var touchStartY = 0;

  function show(index) {
    var n = images.length;
    if (!n) return;
    currentIndex = (index + n) % n;
    var item = images[currentIndex];
    lightboxImg.src = item.src;
    lightboxImg.alt = item.alt;
    lightboxCaption.textContent = item.caption + '  ·  ' + (currentIndex + 1) + ' / ' + n;

    [currentIndex - 1, currentIndex + 1].forEach(function (i) {
      var pre = new Image();
      pre.src = images[(i + n) % n].src;
    });
  }

  function openLightbox(index) {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    show(index);
    lightbox.hidden = false;
    window.requestAnimationFrame(function () {
      lightbox.classList.add('is-active');
    });
    focusWhenReady(lightboxClose);
    document.body.classList.add('no-scroll');
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.classList.remove('is-active');
    var returnTo = images[currentIndex] && images[currentIndex].el;
    closeTimer = setTimeout(function () {
      lightbox.hidden = true;
      lightboxImg.removeAttribute('src');
      lightboxImg.alt = '';
      document.body.classList.remove('no-scroll');
      closeTimer = null;
    }, reduceMotion.matches ? 0 : 300);
    if (returnTo) returnTo.focus({ preventScroll: true });
  }

  allItems.forEach(function (item) {
    var img = item.querySelector('img');
    var caption = item.dataset.caption || '';
    item.setAttribute('role', 'button');
    item.setAttribute('tabindex', '0');
    item.setAttribute('aria-label', 'View larger: ' + (caption || (img ? img.getAttribute('alt') : '')));
    item.addEventListener('click', function () {
      if (item.classList.contains('is-filtered-out')) return;
      track('lightbox_open');
      var idx = indexForEl(item);
      if (idx >= 0) openLightbox(idx);
    });
    item.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (item.classList.contains('is-filtered-out')) return;
        track('lightbox_open');
        var idx = indexForEl(item);
        if (idx >= 0) openLightbox(idx);
      }
    });
  });

  /* ── Gallery filters ── */
  var currentFilter = 'all';
  var gallery = document.getElementById('gallery');
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));

  function applyFilter(cat) {
    currentFilter = cat;
    if (lightbox && !lightbox.hidden) closeLightbox();
    // Filters only ever touch the portfolio grid, never other sections.
    allItems.forEach(function (el) {
      if (!gallery || !gallery.contains(el)) return;
      var match = (cat === 'all') || (el.dataset.category === cat);
      el.classList.toggle('is-filtered-out', !match);
    });
    if (gallery) gallery.classList.toggle('is-filtering', cat !== 'all');
    buildImages();
    var countEl = document.getElementById('galleryCount');
    if (countEl) countEl.textContent = String(images.length);
    filterButtons.forEach(function (b) {
      var active = b.dataset.filter === cat;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () { applyFilter(btn.dataset.filter); });
  });

  if (lightbox) {
    lightboxClose.addEventListener('click', closeLightbox);
    lightboxPrev.addEventListener('click', function () { show(currentIndex - 1); });
    lightboxNext.addEventListener('click', function () { show(currentIndex + 1); });
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox || e.target.classList.contains('lightbox-stage')) closeLightbox();
    });

    lightbox.addEventListener('touchstart', function (e) {
      touchStartX = e.changedTouches[0].clientX;
      touchStartY = e.changedTouches[0].clientY;
    }, { passive: true });

    lightbox.addEventListener('touchend', function (e) {
      var dx = touchStartX - e.changedTouches[0].clientX;
      var dy = touchStartY - e.changedTouches[0].clientY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        show(currentIndex + (dx > 0 ? 1 : -1));
      } else if (dy < -80 && Math.abs(dy) > Math.abs(dx)) {
        closeLightbox();
      }
    }, { passive: true });
  }

  /* ── Featured rotator: 4 tiles per set on desktop, 2 on phones ── */
  var rotator = document.getElementById('featured');
  if (rotator) {
    var rotItems = Array.prototype.slice.call(rotator.querySelectorAll('.shot'));
    var dotsEl = document.getElementById('featuredDots');
    var interval = parseInt(rotator.getAttribute('data-interval'), 10) || 4500;
    var wide = window.matchMedia('(min-width: 900px)');
    var perView = 0, pages = 0, page = 0, timer = null, paused = false, cleanup = [];

    function setItemState(el, current) {
      el.classList.toggle('is-current', current);
      el.setAttribute('aria-hidden', current ? 'false' : 'true');
      el.setAttribute('tabindex', current ? '0' : '-1');
    }

    function build() {
      var next = wide.matches ? 4 : 2;
      if (next === perView) return;
      perView = next;
      pages = Math.ceil(rotItems.length / perView);
      page = 0;
      rotator.classList.remove('is-ready');
      rotator.innerHTML = '';
      var slots = [];
      for (var s = 0; s < perView; s++) {
        var slot = document.createElement('div');
        slot.className = 'rot-slot';
        rotator.appendChild(slot);
        slots.push(slot);
      }
      rotItems.forEach(function (el, k) {
        el.classList.remove('is-leaving');
        el.style.setProperty('--i', k % perView);
        el.dataset.page = String(Math.floor(k / perView));
        slots[k % perView].appendChild(el);
        setItemState(el, Math.floor(k / perView) === 0);
      });
      if (dotsEl) {
        dotsEl.innerHTML = '';
        for (var p = 0; p < pages; p++) {
          var b = document.createElement('button');
          b.type = 'button';
          b.setAttribute('aria-label', 'Show set ' + (p + 1) + ' of ' + pages);
          b.addEventListener('click', (function (idx) {
            return function () { go(idx); restart(); };
          })(p));
          dotsEl.appendChild(b);
        }
      }
      syncDots();
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () { rotator.classList.add('is-ready'); });
      });
    }

    function syncDots() {
      if (!dotsEl) return;
      Array.prototype.forEach.call(dotsEl.children, function (b, i) {
        b.setAttribute('aria-current', i === page ? 'true' : 'false');
      });
    }

    function go(target) {
      target = ((target % pages) + pages) % pages;
      if (target === page) return;
      cleanup.forEach(clearTimeout);
      cleanup = [];
      rotItems.forEach(function (el) {
        var p = parseInt(el.dataset.page, 10);
        if (p === page) {
          el.classList.add('is-leaving');
          setItemState(el, false);
          cleanup.push(setTimeout(function () { el.classList.remove('is-leaving'); }, 1300));
        } else if (p === target) {
          el.classList.remove('is-leaving');
          setItemState(el, true);
        } else {
          el.classList.remove('is-leaving');
        }
      });
      page = target;
      syncDots();
    }

    function tick() {
      if (paused || document.hidden || (lightbox && !lightbox.hidden)) return;
      go(page + 1);
    }

    function restart() {
      if (timer) clearInterval(timer);
      timer = reduceMotion.matches ? null : setInterval(tick, interval);
    }

    build();
    restart();
    wide.addEventListener('change', function () { build(); restart(); });
    rotator.addEventListener('mouseenter', function () { paused = true; });
    rotator.addEventListener('mouseleave', function () { paused = false; });
    rotator.addEventListener('focusin', function () { paused = true; });
    rotator.addEventListener('focusout', function () { paused = false; });
    reduceMotion.addEventListener('change', restart);
  }

  /* ── Custom selects: styled listbox mirroring a native <select> ── */
  var selectUid = 0;
  Array.prototype.forEach.call(document.querySelectorAll('select[data-enhance]'), function (native) {
    selectUid += 1;
    var wrap = document.createElement('div');
    wrap.className = 'select';
    native.parentNode.insertBefore(wrap, native);
    wrap.appendChild(native);
    native.setAttribute('tabindex', '-1');
    native.setAttribute('aria-hidden', 'true');

    var label = document.querySelector('label[for="' + native.id + '"]');
    var labelId = native.id + '-label';
    if (label) label.id = labelId;

    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    var valueEl = document.createElement('span');
    valueEl.className = 'select-value';
    valueEl.id = native.id + '-value';
    var chev = document.createElement('span');
    chev.className = 'select-chevron';
    chev.setAttribute('aria-hidden', 'true');
    trigger.appendChild(valueEl);
    trigger.appendChild(chev);
    if (label) {
      trigger.setAttribute('aria-labelledby', labelId + ' ' + valueEl.id);
      label.addEventListener('click', function (e) { e.preventDefault(); trigger.focus(); });
    }

    var menu = document.createElement('ul');
    menu.className = 'select-menu';
    menu.id = 'select-menu-' + selectUid;
    menu.setAttribute('role', 'listbox');
    menu.setAttribute('tabindex', '-1');
    if (label) menu.setAttribute('aria-labelledby', labelId);
    trigger.setAttribute('aria-controls', menu.id);

    var opts = Array.prototype.map.call(native.options, function (o, i) {
      var li = document.createElement('li');
      li.className = 'select-option';
      li.id = menu.id + '-opt-' + i;
      li.setAttribute('role', 'option');
      li.textContent = o.textContent;
      li.addEventListener('mousemove', function () { setActive(i); });
      li.addEventListener('click', function () { choose(i); close(true); });
      menu.appendChild(li);
      return li;
    });

    wrap.appendChild(trigger);
    wrap.appendChild(menu);

    var active = native.selectedIndex;
    var typed = '', typedTimer = null;

    function render() {
      valueEl.textContent = native.options[native.selectedIndex].textContent;
      opts.forEach(function (li, i) {
        li.setAttribute('aria-selected', i === native.selectedIndex ? 'true' : 'false');
      });
    }

    function setActive(i) {
      active = Math.max(0, Math.min(opts.length - 1, i));
      opts.forEach(function (li, k) { li.classList.toggle('is-active', k === active); });
      menu.setAttribute('aria-activedescendant', opts[active].id);
    }

    function choose(i) {
      if (native.selectedIndex !== i) {
        native.selectedIndex = i;
        native.dispatchEvent(new Event('change', { bubbles: true }));
      }
      render();
    }

    function open() {
      if (wrap.classList.contains('is-open')) return;
      wrap.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
      setActive(native.selectedIndex);
      menu.focus({ preventScroll: true });
    }

    function close(refocus) {
      if (!wrap.classList.contains('is-open')) return;
      wrap.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
      if (refocus) trigger.focus({ preventScroll: true });
    }

    trigger.addEventListener('click', function () {
      if (wrap.classList.contains('is-open')) close(true); else open();
    });

    trigger.addEventListener('keydown', function (e) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].indexOf(e.key) !== -1) {
        e.preventDefault();
        open();
      }
    });

    menu.addEventListener('keydown', function (e) {
      switch (e.key) {
        case 'ArrowDown': e.preventDefault(); setActive(active + 1); break;
        case 'ArrowUp': e.preventDefault(); setActive(active - 1); break;
        case 'Home': e.preventDefault(); setActive(0); break;
        case 'End': e.preventDefault(); setActive(opts.length - 1); break;
        case 'Enter':
        case ' ': e.preventDefault(); choose(active); close(true); break;
        case 'Escape': e.preventDefault(); e.stopPropagation(); close(true); break;
        case 'Tab': choose(active); close(false); break;
        default:
          if (e.key.length === 1) {
            typed += e.key.toLowerCase();
            clearTimeout(typedTimer);
            typedTimer = setTimeout(function () { typed = ''; }, 600);
            for (var k = 0; k < opts.length; k++) {
              if (opts[k].textContent.toLowerCase().indexOf(typed) === 0) { setActive(k); break; }
            }
          }
      }
    });

    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) close(false);
    });

    native.addEventListener('change', render);
    render();
  });

  /* ── Lightweight analytics (Vercel Web Analytics) ── */
  function track(name) {
    if (typeof window.va === 'function') window.va('event', { name: name });
  }

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-track]') : null;
    if (!el) return;
    track(el.getAttribute('data-track'));
  }, { capture: true });

  document.addEventListener('focusin', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) {
      track('form_start');
    }
  }, { once: true });

  /* ── Contact form: open the visitor's email app with a prefilled message ── */
  /* ── Newsletter form: open Buttondown confirmation in a new window ── */
  var newsletterForm = document.querySelector('.newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', function () {
      window.open('https://buttondown.email/mosesbarasa', 'popupwindow');
    });
  }

  var contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }
      var name = (contactForm.querySelector('#cf-name').value || '').trim();
      var email = (contactForm.querySelector('#cf-email').value || '').trim();
      var message = (contactForm.querySelector('#cf-message').value || '').trim();
      var typeEl = contactForm.querySelector('#cf-type');
      var type = typeEl ? typeEl.value : '';
      var whenEl = contactForm.querySelector('#cf-when');
      var when = whenEl ? whenEl.value : '';
      var subject = 'Booking enquiry' + (type ? ' (' + type + ')' : '') + ' — ' + (name || 'Moses Barasa portfolio');
      var body = 'Name: ' + name + '\nEmail: ' + email + (type ? '\nShoot type: ' + type : '') + (when ? '\nTimeline: ' + when : '') + '\n\n' + message;
      var mailto = 'mailto:mosesbarasa17@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      track('form_submit');
      window.location.href = mailto;
    });
  }

  function setInert(targets, value) {
    Array.prototype.forEach.call(targets, function (el) {
      if (!el) return;
      if (value) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    });
  }

  var inertTargets = [document.querySelector('.skip-link'), document.querySelector('header'), document.querySelector('main'), document.querySelector('footer'), document.querySelector('.dock')];

  var _openLightbox = openLightbox;
  openLightbox = function (index) {
    _openLightbox(index);
    setInert(inertTargets, true);
  };

  var _closeLightbox = closeLightbox;
  closeLightbox = function () {
    _closeLightbox();
    // remove inert after the close animation finishes
    setTimeout(function () { setInert(inertTargets, false); }, reduceMotion.matches ? 0 : 320);
  };

  document.addEventListener('keydown', function (e) {
    if (lightbox && !lightbox.hidden) {
      if (e.key === 'Escape') { closeLightbox(); return; }
      if (e.key === 'ArrowLeft') { show(currentIndex - 1); return; }
      if (e.key === 'ArrowRight') { show(currentIndex + 1); return; }
      if (e.key === 'Home') { show(0); return; }
      if (e.key === 'End') { show(images.length - 1); return; }
      if (e.key === 'Tab') {
        var focusables = Array.prototype.slice.call(lightbox.querySelectorAll('button, [tabindex]:not([tabindex="-1"])'));
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (!lightbox.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
          return;
        }
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      return;
    }

    if (isMenuOpen()) {
      if (e.key === 'Escape') { closeMenu(true); return; }
      if (e.key === 'Tab') {
        var menuLinks = Array.prototype.slice.call(navMenu.querySelectorAll('a'));
        if (!menuLinks.length) return;
        var mFirst = menuLinks[0];
        var mLast = menuLinks[menuLinks.length - 1];
        if (e.shiftKey && document.activeElement === mFirst) { e.preventDefault(); mLast.focus(); }
        else if (!e.shiftKey && document.activeElement === mLast) { e.preventDefault(); mFirst.focus(); }
      }
      return;
    }
  });

  // Close the mobile menu when clicking outside of it.
  document.addEventListener('click', function (e) {
    if (!isMenuOpen()) return;
    if (navMenu.contains(e.target) || (navToggle && navToggle.contains(e.target))) return;
    closeMenu(false);
  }, true);
})();
