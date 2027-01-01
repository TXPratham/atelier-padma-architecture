import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

import { initFrameScrubber } from './frameScrubber.js';
import { initCraneTransition } from './craneTransition.js';
import { initTransitions } from './transitions.js';
import { initPortfolio } from './portfolio.js';

gsap.registerPlugin(ScrollTrigger);

const FALLBACK_MANIFEST = {
  constructionFrameCount: 96,
  framePattern: 'frames/construction/frame_{index}.webp',
  videoPath: 'videos/construction-flow.mp4',
  works: [
    {
      id: 'arch-kyoto-courtyard',
      src: 'assets/arch-kyoto-courtyard.jpg',
      title: 'Kadri Cedar Residence',
      location: 'Kadri Hills, Mangaluru',
      category: 'residential',
      year: '2026',
      area: '840 sqm',
    },
    {
      id: 'hero-pavilion',
      src: 'assets/hero-pavilion.jpg',
      title: 'Ullal Water Pavilion',
      location: 'Ullal Waterfront, Mangaluru',
      category: 'cultural',
      year: '2025',
      area: '1,850 sqm',
    },
    {
      id: 'aurora-villa',
      src: 'assets/project-aurora-villa.jpg',
      title: 'Bejai Glass Villa',
      location: 'Bejai, Mangaluru',
      category: 'residential',
      year: '2025',
      area: '1,120 sqm',
    },
    {
      id: 'prism-museum',
      src: 'assets/project-prism-museum.jpg',
      title: 'Balmatta Art Atrium',
      location: 'Balmatta, Mangaluru',
      category: 'cultural',
      year: '2024',
      area: '6,400 sqm',
    },
    {
      id: 'neon-tower',
      src: 'assets/project-neon-tower.jpg',
      title: 'Kankanady Copper Sky Tower',
      location: 'Kankanady, Mangaluru',
      category: 'tower',
      year: '2026',
      area: '28,600 sqm',
    },
    {
      id: 'solstice-courtyard',
      src: 'assets/project-solstice-courtyard.jpg',
      title: 'Derebail Laterite Courtyard',
      location: 'Derebail, Mangaluru',
      category: 'residential',
      year: '2024',
      area: '1,420 sqm',
    },
  ],
};

/**
 * Normalize asset paths so relative assets work cleanly under Vite base './'
 */
export function resolveAssetUrl(path) {
  if (!path) return '';
  if (/^(https?:|data:|blob:|\/)/.test(path)) return path;
  return `./${path.replace(/^\.?\//, '')}`;
}

async function loadManifest() {
  try {
    const res = await fetch('./assets/manifest.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data;
  } catch (err) {
    console.warn('[Atelier Padma] Falling back to default manifest:', err);
    return FALLBACK_MANIFEST;
  }
}

function initSmoothScroll() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lenis = new Lenis({
    duration: prefersReduced ? 0.01 : 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: !prefersReduced,
    wheelMultiplier: 0.95,
    touchMultiplier: 1.5,
  });

  lenis.on('scroll', ScrollTrigger.update);

  const onTick = (time) => {
    lenis.raf(time * 1000);
  };
  gsap.ticker.add(onTick);
  gsap.ticker.lagSmoothing(0);

  window.__ATELIER_LENIS__ = lenis;
  return lenis;
}

function initNavbar(lenis) {
  const navBar = document.getElementById('navbar');
  const progressBar = document.getElementById('navProgressBar');
  const chapterCodeEl = document.getElementById('navChapterCode');
  const chapterTitleEl = document.getElementById('navChapterTitle');
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const chapterSections = Array.from(document.querySelectorAll('[data-chapter]'));

  const updateProgress = () => {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
    if (progressBar) {
      progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
    if (navBar) {
      navBar.classList.toggle('is-scrolled', window.scrollY > 40);
    }
  };

  lenis.on('scroll', updateProgress);
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  // Track active section chapter
  chapterSections.forEach((sec) => {
    const code = sec.getAttribute('data-chapter') || '';
    const title = sec.getAttribute('data-chapter-title') || '';
    const secId = sec.id ? `#${sec.id}` : '';

    ScrollTrigger.create({
      trigger: sec,
      start: 'top 45%',
      end: 'bottom 45%',
      onEnter: () => setActiveChapter(code, title, secId),
      onEnterBack: () => setActiveChapter(code, title, secId),
    });
  });

  function setActiveChapter(code, title, secId) {
    if (chapterCodeEl && code) chapterCodeEl.textContent = code;
    if (chapterTitleEl && title) chapterTitleEl.textContent = title;
    navLinks.forEach((link) => {
      const href = link.getAttribute('href');
      link.classList.toggle('is-active', Boolean(secId && href === secId));
    });
  }

  // Smooth anchor scrolling for navbar links & CTA buttons
  document.querySelectorAll('a[href^="#sec-"], a[href^="#site"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const targetEl = document.querySelector(targetId);
      if (!targetEl) return;
      e.preventDefault();
      lenis.scrollTo(targetEl, { duration: 1.25, offset: 0 });
    });
  });
}

function runPreloader({ firstFrameReady, lenis, onReveal }) {
  const preloader = document.getElementById('preloader');
  if (!preloader) {
    document.body.classList.remove('is-loading');
    onReveal?.();
    return;
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    preloader.style.display = 'none';
    document.body.classList.remove('is-loading');
    onReveal?.();
    return;
  }

  lenis.stop();

  const drawPaths = Array.from(preloader.querySelectorAll('.preloader-draw-path'));
  const shutters = Array.from(preloader.querySelectorAll('.preloader-shutter'));
  const percentEl = document.getElementById('preloaderPercent');
  const barEl = document.getElementById('preloaderBar');
  const innerEl = preloader.querySelector('.preloader-stage') || preloader.querySelector('#preloaderSvg')?.parentElement;

  // Prepare SVG stroke lengths for architectural line-drafting effect
  drawPaths.forEach((path) => {
    let len = 320;
    try {
      if (typeof path.getTotalLength === 'function') {
        len = Math.ceil(path.getTotalLength()) || 320;
      }
    } catch {
      len = 320;
    }
    gsap.set(path, {
      strokeDasharray: len,
      strokeDashoffset: len,
    });
  });

  const counter = { value: 0 };
  const updateCounter = () => {
    const v = Math.round(counter.value);
    if (percentEl) percentEl.textContent = `${String(v).padStart(2, '0')}%`;
    if (barEl) barEl.style.width = `${v}%`;
  };

  const introTl = gsap.timeline();

  // Phase 1: Draft lotus geometry & animate counter to 88%
  if (drawPaths.length) {
    introTl.to(
      drawPaths,
      {
        strokeDashoffset: 0,
        duration: 0.95,
        stagger: 0.045,
        ease: 'power2.inOut',
      },
      0
    );
  }

  introTl.to(
    counter,
    {
      value: 88,
      duration: 0.95,
      ease: 'power2.out',
      onUpdate: updateCounter,
    },
    0
  );

  // Wait for both intro drafting AND first construction frame (capped at 900ms so we never stall)
  const frameGate = Promise.race([
    firstFrameReady || Promise.resolve(),
    new Promise((resolve) => setTimeout(resolve, 900)),
  ]);

  const introDone = new Promise((resolve) => {
    introTl.eventCallback('onComplete', resolve);
  });

  Promise.all([introDone, frameGate]).then(() => {
    const exitTl = gsap.timeline({
      onComplete: () => {
        preloader.classList.add('is-done');
        preloader.style.display = 'none';
        preloader.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-loading');
        lenis.start();
        ScrollTrigger.refresh();
      },
    });

    exitTl.to(counter, {
      value: 100,
      duration: 0.28,
      ease: 'power2.out',
      onUpdate: updateCounter,
    });

    if (innerEl && innerEl !== preloader) {
      exitTl.to(
        innerEl,
        {
          opacity: 0,
          y: -18,
          duration: 0.32,
          ease: 'power2.in',
        },
        '+=0.05'
      );
    }

    if (shutters.length) {
      exitTl.to(
        shutters,
        {
          scaleY: 0,
          transformOrigin: 'top center',
          duration: 0.68,
          stagger: 0.055,
          ease: 'power4.inOut',
        },
        '-=0.14'
      );
    } else {
      exitTl.to(
        preloader,
        {
          opacity: 0,
          duration: 0.5,
          ease: 'power2.inOut',
        },
        '-=0.1'
      );
    }

    // Trigger hero entrance slightly before shutters finish for seamless continuity
    exitTl.call(() => {
      document.body.classList.remove('is-loading');
      onReveal?.();
    }, null, '-=0.35');
  });
}

async function boot() {
  const lenis = initSmoothScroll();
  const manifest = await loadManifest();

  // Populate dynamic architectural image slots & archive before ScrollTrigger calculates heights
  initPortfolio({ manifest, lenis });

  // Initialize 2D Canvas Construction Scrubber (begins immediate frame 0 load + batched preload)
  const scrubber = initFrameScrubber({ manifest, lenis });

  // Initialize T03 2D Shadow Crane lifting transition
  initCraneTransition();

  // Initialize T01, T04–T10, T12 transitions
  const transitions = initTransitions({ lenis });

  // Navbar scroll progress + active chapter sync
  initNavbar(lenis);

  // Refresh ScrollTrigger once images/fonts settle
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 160);
  });

  // Run Preloader curtain & reveal Hero
  runPreloader({
    firstFrameReady: scrubber.firstFrameReady,
    lenis,
    onReveal: () => transitions.playHeroEntrance(),
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
