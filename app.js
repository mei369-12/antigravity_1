/* ==========================================================================
   Bean & Brew — Unified Application Logic
   SPA Router | Canvas Scroll Animation | Menu Filters | WhatsApp | Forms
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  // ─── DOM References ────────────────────────────────────────────────────────
  const loader            = document.getElementById('loader');
  const progressBar       = document.getElementById('loader-progress');
  const progressPercent   = document.getElementById('loader-percentage');

  const canvas            = document.getElementById('animation-canvas');
  const ctx               = canvas ? canvas.getContext('2d') : null;
  const animationSection  = document.getElementById('scroll-animation-container');
  const heroContent       = document.getElementById('hero-content');
  const scrollPrompt      = document.getElementById('scroll-prompt-btn');

  const mobileToggle      = document.getElementById('mobile-menu-toggle');
  const mobileMenu        = document.getElementById('mobile-menu');
  const hamburgerIcon     = document.getElementById('hamburger-icon');

  const menuSearchInput   = document.getElementById('menu-search-input');
  const menuCategoryChips = document.getElementById('menu-category-chips');
  const menuGrid          = document.getElementById('menu-items-grid');
  const menuEmptyState    = document.getElementById('menu-empty-state');

  const reservationForm   = document.getElementById('reservation-form');
  const reservationSuccess= document.getElementById('reservation-success');
  const contactForm       = document.getElementById('contact-form');
  const contactSuccess    = document.getElementById('contact-success');

  // ─── Canvas Frame Config ───────────────────────────────────────────────────
  const TOTAL_FRAMES = 240;
  const images = [];
  let loadedCount = 0;

  // Animation state with lerp smoothing
  let scrollProgress = 0;
  let targetScrollProgress = 0;
  const LERP = 0.08;
  let rafId = null;

  // ─── Image Preloader ───────────────────────────────────────────────────────
  function getFrameUrl(i) {
    const p = String(i).padStart(3, '0');
    return `frames/ezgif-frame-${p}.jpg`;
  }

  function preloadImages() {
    return new Promise((resolve) => {
      for (let i = 1; i <= TOTAL_FRAMES; i++) {
        const img = new Image();
        img.src = getFrameUrl(i);

        img.onload = () => {
          loadedCount++;
          updateProgress();
          if (loadedCount === TOTAL_FRAMES) setTimeout(resolve, 300);
        };

        img.onerror = () => {
          // Count error frames too so we don't hang
          loadedCount++;
          updateProgress();
          if (loadedCount === TOTAL_FRAMES) resolve();
        };

        images.push(img);
      }
    });
  }

  function updateProgress() {
    const pct = Math.floor((loadedCount / TOTAL_FRAMES) * 100);
    if (progressBar)     progressBar.style.width = `${pct}%`;
    if (progressPercent) progressPercent.textContent = `${pct}%`;
  }

  // ─── Canvas Rendering ──────────────────────────────────────────────────────
  function resizeCanvas() {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width  = window.innerWidth  * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.scale(dpr, dpr);
    drawFrame(frameFromProgress(scrollProgress));
  }

  function drawFrame(index) {
    if (!canvas || !ctx) return;
    const img = images[index - 1];
    if (!img || !img.complete || !img.naturalWidth) return;

    const cW = window.innerWidth;
    const cH = window.innerHeight;
    const iW = img.naturalWidth;
    const iH = img.naturalHeight;
    const ratio = iW / iH;
    const cRatio = cW / cH;

    let rW, rH, xOff, yOff;
    if (cRatio > ratio) {
      rW   = cW;
      rH   = cW / ratio;
      xOff = 0;
      yOff = (cH - rH) / 2;
    } else {
      rH   = cH;
      rW   = cH * ratio;
      xOff = (cW - rW) / 2;
      yOff = 0;
    }

    ctx.clearRect(0, 0, cW, cH);
    ctx.drawImage(img, xOff, yOff, rW, rH);
  }

  function frameFromProgress(p) {
    return Math.max(1, Math.min(TOTAL_FRAMES, Math.floor(p * (TOTAL_FRAMES - 1)) + 1));
  }

  // ─── Scroll Progress (for home animation section) ─────────────────────────
  function updateScrollTarget() {
    if (!animationSection) return;
    const rect = animationSection.getBoundingClientRect();
    const totalScroll = animationSection.scrollHeight - window.innerHeight;
    if (totalScroll <= 0) return;
    targetScrollProgress = Math.max(0, Math.min(1, -rect.top / totalScroll));
  }

  function updateHeroOverlay(p) {
    if (!heroContent) return;
    const fade = Math.min(1, p / 0.25);
    heroContent.style.opacity    = String(1 - fade);
    heroContent.style.transform  = `translate(-50%, ${-50 - fade * 40}%)`;
    heroContent.style.visibility = fade >= 1 ? 'hidden' : 'visible';
  }

  function renderLoop() {
    const diff = targetScrollProgress - scrollProgress;
    if (Math.abs(diff) > 0.0001) {
      scrollProgress += diff * LERP;
      drawFrame(frameFromProgress(scrollProgress));
      updateHeroOverlay(scrollProgress);
    } else if (scrollProgress !== targetScrollProgress) {
      scrollProgress = targetScrollProgress;
      drawFrame(frameFromProgress(scrollProgress));
      updateHeroOverlay(scrollProgress);
    }
    rafId = requestAnimationFrame(renderLoop);
  }

  // ─── SPA Router ────────────────────────────────────────────────────────────
  const VIEWS = ['home', 'menu', 'about', 'gallery', 'reservations', 'contact'];
  const NAV_LINKS = document.querySelectorAll('.nav-link, .mobile-nav-link');

  function getHash() {
    const h = window.location.hash.replace('#', '').toLowerCase().trim();
    return VIEWS.includes(h) ? h : 'home';
  }

  function navigateTo(page) {
    // Hide all views — remove active class and use display:none
    VIEWS.forEach(v => {
      const el = document.getElementById(`view-${v}`);
      if (!el) return;
      el.classList.remove('active-page');
      // Reset inline styles so CSS class controls display
      el.style.removeProperty('display');
      el.style.removeProperty('opacity');
      el.style.removeProperty('transform');
    });

    // Show target view with CSS transition
    const target = document.getElementById(`view-${page}`);
    if (target) {
      // Set display first, then let CSS transition handle opacity/transform
      target.style.display = 'block';
      // Double-rAF: ensure browser processes display:block before adding active class
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          target.classList.add('active-page');
          // Trigger scroll fade-in for elements in the newly visible view
          setTimeout(observeScrollFadeIns, 100);
        });
      });
    }

    // Jump to top instantly (smooth would fight with SPA transition)
    window.scrollTo({ top: 0 });

    // Update navbar active state
    updateNavActive(page);

    // Manage canvas animation RAF
    if (page === 'home') {
      // Resume render loop on home
      if (!rafId) rafId = requestAnimationFrame(renderLoop);
    } else {
      // Pause render loop off home to save CPU
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    }

    // Close mobile menu if open
    closeMobileMenu();
  }

  function updateNavActive(page) {
    // Update all nav links (desktop + mobile)
    document.querySelectorAll('a[href^="#"]').forEach(link => {
      const dest = (link.getAttribute('href') || '').replace('#', '');
      if (!VIEWS.includes(dest)) return;

      if (dest === page) {
        link.classList.add('text-primary', 'font-bold');
        link.classList.remove('text-on-surface-variant');
        // Add bottom border only on desktop nav links
        if (link.classList.contains('nav-link')) {
          link.classList.add('border-b-2', 'border-primary', 'pb-0.5');
        }
      } else {
        link.classList.remove('text-primary', 'font-bold', 'border-b-2', 'border-primary', 'pb-0.5');
        link.classList.add('text-on-surface-variant');
      }
    });
  }

  // Handle hash changes (browser back/forward)
  window.addEventListener('hashchange', () => navigateTo(getHash()));

  // Nav link clicks — intercept and use router
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const target = link.getAttribute('href').replace('#', '');
      if (VIEWS.includes(target)) {
        e.preventDefault();
        history.pushState(null, '', `#${target}`);
        navigateTo(target);
      }
    });
  });

  // ─── Mobile Navigation ─────────────────────────────────────────────────────
  function openMobileMenu() {
    mobileMenu.style.opacity = '1';
    mobileMenu.style.pointerEvents = 'auto';
    hamburgerIcon.textContent = 'close';
    document.body.style.overflow = 'hidden';
  }

  function closeMobileMenu() {
    if (!mobileMenu) return;
    mobileMenu.style.opacity = '0';
    mobileMenu.style.pointerEvents = 'none';
    hamburgerIcon.textContent = 'menu';
    document.body.style.overflow = '';
  }

  if (mobileToggle) {
    mobileToggle.addEventListener('click', () => {
      const isOpen = mobileMenu.style.opacity === '1';
      isOpen ? closeMobileMenu() : openMobileMenu();
    });
  }

  // Close mobile menu when clicking outside
  if (mobileMenu) {
    mobileMenu.addEventListener('click', (e) => {
      if (e.target === mobileMenu) closeMobileMenu();
    });
  }

  // ─── Menu: Category Filter ─────────────────────────────────────────────────
  let activeCategory = 'all';
  let activeSearch   = '';

  function filterMenuItems() {
    if (!menuGrid) return;
    const cards = menuGrid.querySelectorAll('.menu-item-card');
    let visibleCount = 0;

    cards.forEach(card => {
      const category = card.dataset.category || '';
      const name     = card.querySelector('.item-name')?.textContent?.toLowerCase() || '';
      const desc     = card.querySelector('p')?.textContent?.toLowerCase() || '';

      const matchesCategory = activeCategory === 'all' || category === activeCategory;
      const matchesSearch   = activeSearch === '' || name.includes(activeSearch) || desc.includes(activeSearch);

      if (matchesCategory && matchesSearch) {
        card.style.display = '';
        card.style.animation = 'fadeInUp 0.4s ease forwards';
        visibleCount++;
      } else {
        card.style.display = 'none';
      }
    });

    // Show empty state if nothing visible
    if (menuEmptyState) {
      menuEmptyState.classList.toggle('hidden', visibleCount > 0);
    }
  }

  // Category chip clicks
  if (menuCategoryChips) {
    menuCategoryChips.querySelectorAll('button[data-category]').forEach(chip => {
      chip.addEventListener('click', () => {
        activeCategory = chip.dataset.category;

        // Update chip active states
        menuCategoryChips.querySelectorAll('button').forEach(c => {
          c.classList.remove('bg-primary', 'text-white');
          c.classList.add('bg-secondary-container', 'text-primary');
        });
        chip.classList.add('bg-primary', 'text-white');
        chip.classList.remove('bg-secondary-container', 'text-primary');

        filterMenuItems();
      });
    });
  }

  // Search input (instant filtering)
  if (menuSearchInput) {
    menuSearchInput.addEventListener('input', () => {
      activeSearch = menuSearchInput.value.toLowerCase().trim();
      filterMenuItems();
    });
  }

  // ─── WhatsApp Order Buttons ────────────────────────────────────────────────
  const WA_NUMBER = '923001234567';

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-order-whatsapp');
    if (!btn) return;
    const itemName = btn.dataset.item || 'an item';
    const message  = encodeURIComponent(`Hi Bean & Brew! 👋 I'd like to order: *${itemName}*. Please confirm availability and pricing. Thank you!`);
    window.open(`https://wa.me/${WA_NUMBER}?text=${message}`, '_blank', 'noopener,noreferrer');
  });

  // Home page "Explore Menu" popular serving cards → navigate to menu
  document.querySelectorAll('a[href="#menu"], button[data-goto="menu"]').forEach(el => {
    el.addEventListener('click', (e) => {
      if (el.tagName === 'A') {
        e.preventDefault();
        history.pushState(null, '', '#menu');
        navigateTo('menu');
      }
    });
  });

  // ─── Formspree Forms ────────────────────────────────────────────────────────
  async function handleFormSubmit(form, successEl) {
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('[type="submit"]');
      const originalText = submitBtn?.innerHTML || '';

      // Loading state
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span class="material-symbols-outlined animate-spin text-sm">autorenew</span> Sending...`;
      }

      try {
        const data = new FormData(form);
        const response = await fetch(form.action, {
          method: 'POST',
          body: data,
          headers: { 'Accept': 'application/json' }
        });

        if (response.ok) {
          // Show success state
          form.style.display = 'none';
          if (successEl) {
            successEl.classList.remove('hidden');
            successEl.style.display = 'flex';
          }
        } else {
          throw new Error('Server error');
        }
      } catch (err) {
        // Reset button and show alert
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalText;
        }
        alert('Something went wrong. Please try again or contact us via WhatsApp.');
      }
    });
  }

  handleFormSubmit(reservationForm, reservationSuccess);
  handleFormSubmit(contactForm, contactSuccess);

  // ─── Scroll Prompt click (Home) ────────────────────────────────────────────
  if (scrollPrompt) {
    scrollPrompt.addEventListener('click', () => {
      window.scrollTo({ top: window.innerHeight * 0.5, behavior: 'smooth' });
    });
  }

  // ─── Scroll Fade-In Observer ───────────────────────────────────────────────
  let fadeObserver = null;

  function observeScrollFadeIns() {
    // Disconnect previous observer if any
    if (fadeObserver) fadeObserver.disconnect();

    fadeObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          fadeObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    document.querySelectorAll('.scroll-fade-in:not(.is-visible)').forEach(el => {
      fadeObserver.observe(el);
    });
  }

  // ─── Window Events ─────────────────────────────────────────────────────────
  window.addEventListener('scroll', () => {
    updateScrollTarget();
  }, { passive: true });

  window.addEventListener('resize', () => {
    resizeCanvas();
  });

  // ─── Inline keyframe for menu card fade-in ─────────────────────────────────
  const styleTag = document.createElement('style');
  styleTag.textContent = `
    @keyframes fadeInUp {
      from { opacity: 0; transform: translateY(20px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes autorenew-spin {
      to { transform: rotate(360deg); }
    }
    .animate-spin {
      animation: autorenew-spin 1s linear infinite;
      display: inline-block;
    }
    /* Smooth hide/show for SPA views */
    .page-view {
      transition: opacity 0.35s ease-out, transform 0.35s ease-out;
    }
  `;
  document.head.appendChild(styleTag);

  // ─── Bootstrap ─────────────────────────────────────────────────────────────
  async function init() {
    // Preload all 240 frames; loader shows progress bar as they come in
    await preloadImages();

    // Smooth fade out the loader overlay
    if (loader) {
      loader.style.transition = 'opacity 0.5s ease, visibility 0.5s';
      loader.style.opacity = '0';
      loader.style.visibility = 'hidden';
      loader.style.pointerEvents = 'none';
    }

    // Give loader fade-out time to start, then show site
    await new Promise(r => setTimeout(r, 150));

    // Set up canvas and draw first frame
    resizeCanvas();
    drawFrame(1);

    // Navigate to initial page (URL hash or default home)
    navigateTo(getHash());

    // Initial scroll fade-in sweep
    setTimeout(observeScrollFadeIns, 400);
  }

  init();

});
