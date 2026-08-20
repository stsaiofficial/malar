(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDesktop = () => window.matchMedia('(min-width: 1000px)').matches;

  /* ---------------------------------------------------------------------
     PRELOADER
  --------------------------------------------------------------------- */
  window.addEventListener('load', () => {
    const pre = document.getElementById('preloader');
    if (pre) {
      setTimeout(() => pre.classList.add('is-hidden'), 300);
    }
  });

  /* ---------------------------------------------------------------------
     NAV — scrolled state + hamburger
  --------------------------------------------------------------------- */
  const siteNav = document.getElementById('siteNav');
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');

  function toggleMenu(open) {
    const isOpen = open ?? !mobileMenu.classList.contains('is-open');
    mobileMenu.classList.toggle('is-open', isOpen);
    hamburger.classList.toggle('is-open', isOpen);
    hamburger.setAttribute('aria-expanded', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  hamburger?.addEventListener('click', () => toggleMenu());
  mobileMenu?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => toggleMenu(false)));

  document.getElementById('scrollCue')?.addEventListener('click', () => {
    document.getElementById('intro')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  /* ---------------------------------------------------------------------
     CUSTOM CURSOR (desktop, fine pointer only)
  --------------------------------------------------------------------- */
  const cursorDot = document.getElementById('cursorDot');
  const hasFinePointer = window.matchMedia('(hover:hover) and (pointer:fine)').matches;

  if (cursorDot && hasFinePointer) {
    let cx = 0, cy = 0, tx = 0, ty = 0;
    window.addEventListener('mousemove', (e) => {
      tx = e.clientX; ty = e.clientY;
      cursorDot.classList.add('is-visible');
    });
    const interactiveSelector = 'a, button, .service-card, .gallery-panel, .hscroll-panel, input, select, [data-reveal]';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest?.(interactiveSelector)) cursorDot.classList.add('is-active');
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest?.(interactiveSelector)) cursorDot.classList.remove('is-active');
    });
    function drawCursor() {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      cursorDot.style.transform = `translate(${cx}px, ${cy}px) translate(-50%,-50%)`;
      requestAnimationFrame(drawCursor);
    }
    requestAnimationFrame(drawCursor);
  }

  /* ---------------------------------------------------------------------
     INTERSECTION OBSERVER — robust mobile & desktop reveals
  --------------------------------------------------------------------- */
  const revealEls = document.querySelectorAll('[data-reveal], .reveal-up, .reveal-left, .reveal-right, .reveal-scale, .reveal-mask, .reveal-clip, .reveal-lines');
  
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: [0, 0.05, 0.15], rootMargin: '0px 0px 50px 0px' });

  revealEls.forEach(el => revealObserver.observe(el));

  // Trigger hero & initial viewport elements immediately
  function triggerViewportReveals() {
    const vh = window.innerHeight;
    revealEls.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= vh * 0.95 && rect.bottom >= 0) {
        el.classList.add('in-view');
      }
    });
  }

  // Hero reveals immediately
  document.querySelectorAll('.hero .reveal-up, .hero .reveal-mask').forEach(el => {
    el.classList.add('in-view');
  });

  window.addEventListener('DOMContentLoaded', triggerViewportReveals);
  window.addEventListener('load', () => setTimeout(triggerViewportReveals, 100));

  /* ---------------------------------------------------------------------
     SCROLL PROGRESS BAR & CIRCULAR BACK TO TOP
  --------------------------------------------------------------------- */
  const progressBar = document.getElementById('progressBar');
  const backToTop = document.getElementById('backToTop');
  const scrollProgressCircle = document.getElementById('scrollProgressCircle');
  const circumference = 2 * Math.PI * 18; // ~113.097

  if (scrollProgressCircle) {
    scrollProgressCircle.style.strokeDasharray = `${circumference}`;
    scrollProgressCircle.style.strokeDashoffset = `${circumference}`;
  }

  backToTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  function updateProgress() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(Math.max((scrollTop / docHeight) * 100, 0), 100) : 0;

    if (progressBar) progressBar.style.width = pct + '%';

    if (scrollProgressCircle) {
      const offset = circumference - (pct / 100) * circumference;
      scrollProgressCircle.style.strokeDashoffset = String(offset);
    }

    if (backToTop) {
      backToTop.classList.toggle('is-visible', scrollTop > 250);
    }

    siteNav?.classList.toggle('is-scrolled', scrollTop > 40);
  }

  window.addEventListener('load', updateProgress);

  /* ---------------------------------------------------------------------
     HERO PARALLAX
  --------------------------------------------------------------------- */
  const heroEl = document.getElementById('hero');
  const heroMedia = document.getElementById('heroMedia');
  const heroContent = document.getElementById('heroContent');

  function updateHeroParallax() {
    if (!heroEl || reducedMotion) return;
    const heroHeight = heroEl.offsetHeight;
    const scrollTop = window.scrollY;
    if (scrollTop > heroHeight * 1.15) return;
    const progress = Math.min(scrollTop / heroHeight, 1);
    if (heroMedia) heroMedia.style.transform = `translateY(${progress * 60}px) scale(${1 + progress * 0.08})`;
    if (heroContent) {
      heroContent.style.transform = `translateY(${progress * -70}px)`;
      heroContent.style.opacity = String(1 - progress * 1.3);
    }
  }

  /* ---------------------------------------------------------------------
     PINNED HORIZONTAL SCROLL SYSTEM (Mobile & Desktop Cinematic Scrub)
  --------------------------------------------------------------------- */
  function initHScroll(wrapId, dotsId) {
    const wrap = document.getElementById(wrapId);
    if (!wrap) return () => {};
    const sticky = wrap.querySelector('.hscroll-sticky');
    const track = wrap.querySelector('.hscroll-track');
    const panels = Array.from(wrap.querySelectorAll('[data-panel]'));
    const panelCount = panels.length || Number(wrap.dataset.panels) || 1;
    const dotsWrap = dotsId ? document.getElementById(dotsId) : null;
    let dots = [];

    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      panels.forEach((_, i) => {
        const dot = document.createElement('button');
        dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
        if (i === 0) dot.classList.add('is-active');
        dot.addEventListener('click', (e) => {
          e.preventDefault();
          const wrapTop = wrap.getBoundingClientRect().top + window.scrollY;
          const total = wrap.offsetHeight - window.innerHeight;
          const targetScroll = wrapTop + (i / Math.max(panelCount - 1, 1)) * total;
          window.scrollTo({ top: targetScroll, behavior: reducedMotion ? 'auto' : 'smooth' });
        });
        dotsWrap.appendChild(dot);
      });
      dots = Array.from(dotsWrap.children);
    }

    function setLayout() {
      if (!reducedMotion) {
        wrap.classList.add('is-pinned');
        // On mobile, generous scroll height gives fluid thumb scrubbing feel
        const scrollMultiplier = window.innerWidth <= 600 ? 110 : 100;
        wrap.style.height = (panelCount * scrollMultiplier) + 'vh';
      } else {
        wrap.classList.remove('is-pinned');
        wrap.style.height = 'auto';
        if (track) track.style.transform = 'none';
      }
    }

    function update() {
      if (!wrap.classList.contains('is-pinned')) return;
      const rect = wrap.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      let progress = total > 0 ? (-rect.top) / total : 0;
      progress = Math.min(Math.max(progress, 0), 1);
      const maxTranslate = (panelCount - 1) * 100;
      if (track) track.style.transform = `translateX(-${progress * maxTranslate}vw)`;

      const activeIndex = Math.min(panelCount - 1, Math.round(progress * (panelCount - 1)));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === activeIndex));
      panels.forEach((p, i) => p.classList.toggle('is-active-panel', i === activeIndex));
    }

    // Touch Swipe Assist on Mobile: swiping horizontally scrolls the page
    let touchStartX = 0;
    let touchStartY = 0;
    wrap.addEventListener('touchstart', (e) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    wrap.addEventListener('touchmove', (e) => {
      if (!e.touches[0]) return;
      const deltaX = touchStartX - e.touches[0].clientX;
      const deltaY = touchStartY - e.touches[0].clientY;
      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
        window.scrollBy({ top: deltaX * 1.5, behavior: 'auto' });
        touchStartX = e.touches[0].clientX;
      }
    }, { passive: true });

    window.addEventListener('resize', setLayout);
    setLayout();
    return update;
  }

  const updateTransformScroll = initHScroll('transformScroll', 'transformDots');
  const updateGalleryScroll = initHScroll('galleryScroll', 'galleryDots');

  /* ---------------------------------------------------------------------
     SCROLL LOOP (rAF-throttled)
  --------------------------------------------------------------------- */
  let ticking = false;
  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(() => {
        updateProgress();
        updateHeroParallax();
        updateTransformScroll();
        updateGalleryScroll();
        ticking = false;
      });
      ticking = true;
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('load', onScroll);

  /* ---------------------------------------------------------------------
     TRANSFORMATION MODE TOGGLE & BEFORE/AFTER SPLIT SLIDER
  --------------------------------------------------------------------- */
  const btnTimelineView = document.getElementById('btnTimelineView');
  const btnSplitView = document.getElementById('btnSplitView');
  const transformScroll = document.getElementById('transformScroll');
  const compareContainer = document.getElementById('compareContainer');
  const compareWrapper = document.getElementById('compareWrapper');
  const compareBefore = document.getElementById('compareBefore');
  const compareHandle = document.getElementById('compareHandle');

  if (btnTimelineView && btnSplitView && transformScroll && compareContainer) {
    btnTimelineView.addEventListener('click', () => {
      btnTimelineView.classList.add('is-active');
      btnSplitView.classList.remove('is-active');
      transformScroll.style.display = '';
      compareContainer.style.display = 'none';
      window.dispatchEvent(new Event('resize'));
    });

    btnSplitView.addEventListener('click', () => {
      btnSplitView.classList.add('is-active');
      btnTimelineView.classList.remove('is-active');
      transformScroll.style.display = 'none';
      compareContainer.style.display = 'block';
    });
  }

  if (compareWrapper && compareBefore && compareHandle) {
    let isDragging = false;

    function setSplitPosition(clientX) {
      const rect = compareWrapper.getBoundingClientRect();
      let x = clientX - rect.left;
      x = Math.max(0, Math.min(x, rect.width));
      const percentage = (x / rect.width) * 100;
      compareBefore.style.width = percentage + '%';
      compareHandle.style.left = percentage + '%';
    }

    compareWrapper.addEventListener('mousedown', (e) => {
      isDragging = true;
      setSplitPosition(e.clientX);
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      setSplitPosition(e.clientX);
    });

    window.addEventListener('mouseup', () => { isDragging = false; });

    compareWrapper.addEventListener('touchstart', (e) => {
      isDragging = true;
      if (e.touches[0]) setSplitPosition(e.touches[0].clientX);
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (!isDragging || !e.touches[0]) return;
      setSplitPosition(e.touches[0].clientX);
    }, { passive: true });

    window.addEventListener('touchend', () => { isDragging = false; });
  }

  /* ---------------------------------------------------------------------
     GALLERY FILTERING & LIGHTBOX MODAL
  --------------------------------------------------------------------- */
  const filterPills = document.querySelectorAll('#galleryFilters .filter-pill');
  const galleryPanels = Array.from(document.querySelectorAll('.gallery-panel'));
  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxDesc = document.getElementById('lightboxDesc');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxBackdrop = document.getElementById('lightboxBackdrop');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');

  filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      filterPills.forEach(p => p.classList.remove('is-active'));
      pill.classList.add('is-active');
      const filter = pill.dataset.filter;

      galleryPanels.forEach(panel => {
        if (filter === 'all' || panel.dataset.cat === filter) {
          panel.classList.remove('is-hidden');
        } else {
          panel.classList.add('is-hidden');
        }
      });
    });
  });

  let currentGalleryIndex = 0;
  function openLightbox(index) {
    if (!lightboxModal || !galleryPanels[index]) return;
    currentGalleryIndex = index;
    const panel = galleryPanels[index];
    const fullSrc = panel.dataset.full || panel.querySelector('img')?.src;
    const title = panel.dataset.title || panel.querySelector('figcaption')?.textContent || 'Bridal Look';
    const desc = panel.dataset.desc || 'Malarmeni Bridal Studio Artistry Detail';

    if (lightboxImg) {
      lightboxImg.src = fullSrc;
      lightboxImg.alt = title;
    }
    if (lightboxTitle) lightboxTitle.textContent = title;
    if (lightboxDesc) lightboxDesc.textContent = desc;

    lightboxModal.classList.add('is-open');
    lightboxModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    if (!lightboxModal) return;
    lightboxModal.classList.remove('is-open');
    lightboxModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  galleryPanels.forEach((panel, i) => {
    panel.addEventListener('click', () => openLightbox(i));
  });

  lightboxClose?.addEventListener('click', closeLightbox);
  lightboxBackdrop?.addEventListener('click', closeLightbox);

  lightboxPrev?.addEventListener('click', () => {
    currentGalleryIndex = (currentGalleryIndex - 1 + galleryPanels.length) % galleryPanels.length;
    openLightbox(currentGalleryIndex);
  });

  lightboxNext?.addEventListener('click', () => {
    currentGalleryIndex = (currentGalleryIndex + 1) % galleryPanels.length;
    openLightbox(currentGalleryIndex);
  });

  window.addEventListener('keydown', (e) => {
    if (!lightboxModal?.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') lightboxPrev?.click();
    if (e.key === 'ArrowRight') lightboxNext?.click();
  });

  /* ---------------------------------------------------------------------
     FAQ ACCORDION
  --------------------------------------------------------------------- */
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(item => {
    const trigger = item.querySelector('.faq-trigger');
    trigger?.addEventListener('click', () => {
      const isActive = item.classList.contains('is-active');
      faqItems.forEach(other => {
        other.classList.remove('is-active');
        other.querySelector('.faq-trigger')?.setAttribute('aria-expanded', 'false');
      });
      if (!isActive) {
        item.classList.add('is-active');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ---------------------------------------------------------------------
     TESTIMONIAL SLIDER
  --------------------------------------------------------------------- */
  const track = document.getElementById('testimonialTrack');
  const dotsWrap = document.getElementById('testimonialDots');
  if (track && dotsWrap) {
    const slides = Array.from(track.querySelectorAll('.testimonial-slide'));
    let current = 0;
    let timer;

    slides.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.setAttribute('aria-label', `Show testimonial ${i + 1}`);
      if (i === 0) dot.classList.add('is-active');
      dot.addEventListener('click', () => goTo(i, true));
      dotsWrap.appendChild(dot);
    });
    const dots = Array.from(dotsWrap.children);

    function goTo(index, userTriggered) {
      slides[current].classList.remove('is-active');
      dots[current].classList.remove('is-active');
      current = (index + slides.length) % slides.length;
      slides[current].classList.add('is-active');
      dots[current].classList.add('is-active');
      if (userTriggered) resetTimer();
    }

    // Touch swipe support on Mobile for testimonials
    let tStartX = 0;
    track.addEventListener('touchstart', (e) => {
      tStartX = e.touches[0].clientX;
    }, { passive: true });

    track.addEventListener('touchend', (e) => {
      const diffX = tStartX - e.changedTouches[0].clientX;
      if (Math.abs(diffX) > 40) {
        if (diffX > 0) goTo(current + 1, true);
        else goTo(current - 1, true);
      }
    }, { passive: true });
  }

  /* ---------------------------------------------------------------------
     CONSULTATION FORM (with minimum date & rich WhatsApp generator)
  --------------------------------------------------------------------- */
  const consultForm = document.getElementById('consult');
  const formNote = document.getElementById('formNote');
  const dateInput = document.getElementById('date');

  if (dateInput) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
  }

  consultForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    const date = document.getElementById('date').value;
    const phone = document.getElementById('phone').value.trim();
    const city = document.getElementById('city')?.value.trim() || 'Thanjavur';
    const occasion = document.getElementById('occasion').value;

    const addons = Array.from(consultForm.querySelectorAll('input[name="addon"]:checked'))
      .map(cb => cb.value)
      .join(', ');

    if (!name || !date || !phone) {
      formNote.textContent = 'Please fill in your name, date, and phone number.';
      return;
    }

    formNote.style.color = 'var(--gold)';
    formNote.textContent = `Thank you, ${name}! Generating your WhatsApp priority inquiry for ${date}...`;

    const addonText = addons ? ` Add-ons: ${addons}.` : '';
    const message = encodeURIComponent(
      `Hi Malarmeni Bridal Studio, I'm ${name}.\nI'd like to check date availability for:\n• Occasion: ${occasion}\n• Date: ${date}\n• Location: ${city}${addonText}\n• Contact: ${phone}\n\nPlease share booking details and package brochure.`
    );

    setTimeout(() => {
      window.open(`https://wa.me/919999999999?text=${message}`, '_blank', 'noopener');
      consultForm.reset();
    }, 400);
  });

  /* ---------------------------------------------------------------------
     FOOTER YEAR
  --------------------------------------------------------------------- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

})();

