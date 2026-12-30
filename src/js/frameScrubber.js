import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

function resolvePath(path) {
  if (!path) return '';
  if (/^(https?:|data:|blob:|\/)/.test(path)) return path;
  return `./${path.replace(/^\.?\//, '')}`;
}

function buildFrameUrl(pattern, indexOneBased) {
  const padded = String(indexOneBased).padStart(3, '0');
  const raw = pattern.includes('{index}')
    ? pattern.replace('{index}', padded)
    : `frames/construction/frame_${padded}.webp`;
  return resolvePath(raw);
}

/**
 * Draw an image onto a 2D canvas with crisp CSS `object-fit: cover` math.
 */
function drawCover(ctx, img, width, height) {
  const imgW = img.naturalWidth || img.width;
  const imgH = img.naturalHeight || img.height;
  if (!imgW || !imgH || !width || !height) return;

  const canvasRatio = width / height;
  const imgRatio = imgW / imgH;

  let sx = 0;
  let sy = 0;
  let sw = imgW;
  let sh = imgH;

  if (imgRatio > canvasRatio) {
    // Source is wider than viewport -> crop horizontally
    sw = imgH * canvasRatio;
    sx = (imgW - sw) * 0.5;
  } else {
    // Source is taller than viewport -> crop vertically
    sh = imgW / canvasRatio;
    sy = (imgH - sh) * 0.5;
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
}

/**
 * T02 — Video-to-Frame 2D Canvas Construction Scrubber
 */
export function initFrameScrubber({ manifest, lenis }) {
  const heroSection = document.getElementById('sec-hero');
  const heroCanvas = document.getElementById('heroScrollCanvas');
  const heroFrameCounter = document.getElementById('heroFrameCounter');
  const heroScrollBar = document.getElementById('heroScrollBar');

  const section = document.getElementById('sec-construction');
  const canvas = document.getElementById('constructionCanvas');

  if (!section && !heroSection) {
    return { firstFrameReady: Promise.resolve(), jumpToProgress: () => {} };
  }

  const heroCtx = heroCanvas ? heroCanvas.getContext('2d', { alpha: false }) : null;
  const ctx = canvas ? canvas.getContext('2d', { alpha: false }) : null;
  const dayEl = document.getElementById('constructionDay');
  const elevationEl = document.getElementById('constructionElevation');
  const frameEl = document.getElementById('constructionFrame');
  const progressBarEl = document.getElementById('constructionProgressBar');
  const stageCards = section ? Array.from(section.querySelectorAll('.construction-card[data-stage]')) : [];
  const phasePills = section ? Array.from(section.querySelectorAll('.phase-pill[data-phase]')) : [];

  const frameCount = Math.max(
    1,
    Number(manifest?.constructionFrameCount || manifest?.construction?.frameCount || 96)
  );
  const framePattern =
    manifest?.framePattern ||
    manifest?.construction?.framePattern ||
    'frames/construction/frame_{index}.webp';

  const frames = new Array(frameCount).fill(null);
  const loadedMask = new Array(frameCount).fill(false);

  const state = {
    heroFrame: 0,
    heroLastDrawn: -1,
    heroW: 0,
    heroH: 0,
    currentFrame: 0,
    lastDrawnFrame: -1,
    canvasWidth: 0,
    canvasHeight: 0,
  };

  function sizeOneCanvas(targetCanvas, targetCtx, parentEl) {
    if (!targetCanvas || !targetCtx) return { w: 0, h: 0 };
    const rect = (parentEl || targetCanvas.parentElement).getBoundingClientRect();
    const cssW = Math.max(1, Math.round(rect.width || window.innerWidth));
    const cssH = Math.max(1, Math.round(rect.height || window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    targetCanvas.width = Math.round(cssW * dpr);
    targetCanvas.height = Math.round(cssH * dpr);
    targetCanvas.style.width = `${cssW}px`;
    targetCanvas.style.height = `${cssH}px`;

    targetCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    targetCtx.imageSmoothingEnabled = true;
    targetCtx.imageSmoothingQuality = 'high';
    return { w: cssW, h: cssH };
  }

  function resizeCanvas() {
    if (heroCanvas && heroCtx) {
      const { w, h } = sizeOneCanvas(heroCanvas, heroCtx, heroCanvas.parentElement);
      state.heroW = w;
      state.heroH = h;
      state.heroLastDrawn = -1;
      renderHeroFrame(state.heroFrame, true);
    }
    if (canvas && ctx) {
      const { w, h } = sizeOneCanvas(canvas, ctx, canvas.parentElement || section);
      state.canvasWidth = w;
      state.canvasHeight = h;
      state.lastDrawnFrame = -1;
      renderFrame(state.currentFrame, true);
    }
  }

  function findNearestLoaded(targetIdx) {
    if (loadedMask[targetIdx] && frames[targetIdx]) return targetIdx;
    for (let offset = 1; offset < frameCount; offset++) {
      const prev = targetIdx - offset;
      if (prev >= 0 && loadedMask[prev] && frames[prev]) return prev;
      const next = targetIdx + offset;
      if (next < frameCount && loadedMask[next] && frames[next]) return next;
    }
    return -1;
  }

  function renderHeroFrame(index, force = false) {
    if (!heroCtx) return;
    const clamped = Math.max(0, Math.min(frameCount - 1, Math.round(index)));
    const sourceIdx = findNearestLoaded(clamped);
    if (sourceIdx === -1) return;
    if (!force && sourceIdx === state.heroLastDrawn) return;

    const img = frames[sourceIdx];
    if (!img) return;
    drawCover(heroCtx, img, state.heroW, state.heroH);
    state.heroLastDrawn = sourceIdx;
  }

  function renderFrame(index, force = false) {
    if (!ctx) return;
    const clamped = Math.max(0, Math.min(frameCount - 1, Math.round(index)));
    const sourceIdx = findNearestLoaded(clamped);
    if (sourceIdx === -1) return;
    if (!force && sourceIdx === state.lastDrawnFrame) return;

    const img = frames[sourceIdx];
    if (!img) return;

    drawCover(ctx, img, state.canvasWidth, state.canvasHeight);
    state.lastDrawnFrame = sourceIdx;
  }

  function loadSingleFrame(zeroIdx) {
    return new Promise((resolve) => {
      if (loadedMask[zeroIdx]) {
        resolve(true);
        return;
      }
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        frames[zeroIdx] = img;
        loadedMask[zeroIdx] = true;
        if (zeroIdx === Math.round(state.heroFrame) || state.heroLastDrawn === -1) {
          renderHeroFrame(state.heroFrame, true);
        }
        if (zeroIdx === Math.round(state.currentFrame) || state.lastDrawnFrame === -1) {
          renderFrame(state.currentFrame, true);
        }
        resolve(true);
      };
      img.onerror = () => {
        resolve(false);
      };
      img.src = buildFrameUrl(framePattern, zeroIdx + 1);
    });
  }

  // Load Frame 0 immediately so there is ZERO blank flash!
  const firstFrameReady = loadSingleFrame(0).then(() => {
    renderFrame(0, true);
  });

  // Preload priority anchor frames across the 4 stages, then stream remaining frames in parallel batches
  async function preloadAllFrames() {
    await firstFrameReady;
    const priorityIndices = [
      Math.floor(frameCount * 0.33),
      Math.floor(frameCount * 0.66),
      frameCount - 1,
    ];
    await Promise.all(priorityIndices.map((idx) => loadSingleFrame(idx)));

    const batchSize = 8;
    const remaining = [];
    for (let i = 1; i < frameCount; i++) {
      if (!loadedMask[i]) remaining.push(i);
    }

    for (let i = 0; i < remaining.length; i += batchSize) {
      const slice = remaining.slice(i, i + batchSize);
      await Promise.all(slice.map((idx) => loadSingleFrame(idx)));
    }
  }

  function getStageIndex(progress) {
    return progress < 0.5 ? 0 : 1;
  }

  function updateHud(progress) {
    const clampedP = Math.max(0, Math.min(1, progress));
    const startFrame = Math.floor((frameCount - 1) * 0.5);
    const frameIdx = Math.round(startFrame + clampedP * (frameCount - 1 - startFrame));
    state.currentFrame = frameIdx;
    renderFrame(frameIdx);

    // Day counter: DAY 271 -> DAY 540
    if (dayEl) {
      const day = Math.round(271 + clampedP * 269);
      dayEl.textContent = String(day).padStart(3, '0');
    }

    // Elevation readout: +21.0m -> +34.2m
    if (elevationEl) {
      const elev = 21.0 + clampedP * 13.2;
      elevationEl.textContent = `+${elev.toFixed(1).padStart(4, '0')}m`;
    }

    // Frame index readout: 001 / 096
    if (frameEl) {
      frameEl.textContent = `${String(frameIdx + 1).padStart(3, '0')} / ${String(frameCount).padStart(3, '0')}`;
    }

    // Progress bar fill (uses scaleX per transitions.css)
    if (progressBarEl) {
      progressBarEl.style.transform = `scaleX(${clampedP.toFixed(4)})`;
    }

    // Active stage story card & phase pill highlight
    const activeStage = getStageIndex(clampedP);
    stageCards.forEach((card) => {
      const idx = Number(card.getAttribute('data-stage'));
      card.classList.toggle('is-active', idx === activeStage);
    });
    phasePills.forEach((pill) => {
      const idx = Number(pill.getAttribute('data-phase'));
      const isCurrent = idx === activeStage;
      pill.classList.toggle('is-active', isCurrent);
      pill.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
    });
  }

  function jumpToProgress(targetProgress) {
    const p = Math.max(0, Math.min(1, Number(targetProgress) || 0));
    const rect = section.getBoundingClientRect();
    const secTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
    const targetY = secTop + p * scrollable;

    if (lenis && typeof lenis.scrollTo === 'function') {
      lenis.scrollTo(targetY, { duration: 1.05 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  }

  // Bind clickable phase jump pills
  phasePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const rawP = pill.getAttribute('data-progress');
      const fallbackPhases = [0.02, 0.34, 0.66, 0.96];
      const phaseIdx = Number(pill.getAttribute('data-phase')) || 0;
      const targetP = rawP !== null ? parseFloat(rawP) : fallbackPhases[phaseIdx] ?? 0;
      jumpToProgress(targetP);
    });
  });

  function updateHeroHud(progress) {
    const clampedP = Math.max(0, Math.min(1, progress));
    const frameIdx = Math.round(clampedP * (frameCount - 1));
    state.heroFrame = frameIdx;
    renderHeroFrame(frameIdx);

    if (heroFrameCounter) {
      heroFrameCounter.textContent = `${String(frameIdx + 1).padStart(3, '0')} / ${String(frameCount).padStart(3, '0')}`;
    }
    if (heroScrollBar) {
      heroScrollBar.style.transform = `scaleX(${clampedP.toFixed(4)})`;
    }
  }

  // Initial sizing & HUD state
  resizeCanvas();
  updateHeroHud(0);
  updateHud(0);
  preloadAllFrames();

  // Scrub first-page hero drone construction frames on #sec-hero
  if (heroSection && heroCanvas) {
    const heroProxy = { progress: 0 };
    gsap.to(heroProxy, {
      progress: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: heroSection,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.35,
        invalidateOnRefresh: true,
      },
      onUpdate: () => {
        updateHeroHud(heroProxy.progress);
      },
    });
  }

  // Scrub construction chronicle canvas on #sec-construction
  if (section && canvas) {
    const scrubProxy = { progress: 0 };
    gsap.to(scrubProxy, {
      progress: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.4,
        invalidateOnRefresh: true,
      },
      onUpdate: () => {
        updateHud(scrubProxy.progress);
      },
    });
  }

  window.addEventListener('resize', resizeCanvas);

  return { firstFrameReady, jumpToProgress };
}
