import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

function resolvePath(path) {
  if (!path) return '';
  if (/^(https?:|data:|blob:|\/)/.test(path)) return path;
  return `./${path.replace(/^\.?\//, '')}`;
}

/**
 * Normalize whatever array field manifest.json uses (`works`, `images`, `projects`, `items`)
 */
function extractWorks(manifest) {
  const rawList =
    manifest?.works ||
    manifest?.images ||
    manifest?.projects ||
    manifest?.items ||
    [];

  return rawList
    .map((item, idx) => {
      const src = item.path || item.src || item.file || item.url || '';
      const rawCat = String(item.category || 'cultural').toLowerCase();
      let category = rawCat;
      if (rawCat.includes('construct') || rawCat.includes('stage')) category = 'construction';
      else if (rawCat.includes('tower') || rawCat.includes('sky') || rawCat.includes('high')) category = 'tower';
      else if (rawCat.includes('residen') || rawCat.includes('villa') || rawCat.includes('house')) category = 'residential';
      else category = 'cultural';

      return {
        id: item.id || `work-${idx + 1}`,
        src: resolvePath(src),
        rawSrc: src,
        title: item.title || item.name || `Architectural Study ${String(idx + 1).padStart(2, '0')}`,
        location: item.location || 'International',
        category,
        categoryLabel: item.category || category,
        year: String(item.year || '2025'),
        area: item.area || '—',
        description: item.description || item.subtitle || '',
      };
    })
    .filter((w) => Boolean(w.src));
}

function findWork(works, predicates, fallbackIndex) {
  for (const pred of predicates) {
    const match = works.find(pred);
    if (match) return match;
  }
  return works[fallbackIndex % works.length] || works[0];
}

/**
 * Populate named image slots across T03–T09 dynamically from manifest.json
 * so every architectural image renders with zero broken links.
 */
function populateSectionSlots(works) {
  if (!works.length) return;

  const byFile = (substr) => (w) => w.rawSrc.toLowerCase().includes(substr.toLowerCase());

  const slotMap = {
    philosophy: findWork(works, [byFile('hero-pavilion'), byFile('00-lotus-landmark')], 1),
    'crane-panel': findWork(works, [byFile('hero-pavilion'), byFile('00-lotus-landmark')], 1),
    'filmstrip-0': findWork(works, [byFile('project-aurora-villa')], 2),
    'filmstrip-1': findWork(works, [byFile('arch-forest-glass'), byFile('aurora-villa')], 3),
    'filmstrip-2': findWork(works, [byFile('arch-alpine-timber'), byFile('hero-pavilion')], 4),
    'filmstrip-3': findWork(works, [byFile('arch-waterfront-gallery'), byFile('prism-museum')], 5),
    'split-primary': findWork(works, [byFile('arch-desert-monolith'), byFile('aurora-villa')], 6),
    'split-secondary': findWork(works, [byFile('arch-coastal-terrace'), byFile('solstice-courtyard')], 7),
    iris: findWork(works, [byFile('arch-sky-atrium'), byFile('project-prism-museum')], 3),
    louver: findWork(works, [byFile('project-neon-tower')], 4),
    'compare-daylight': findWork(works, [byFile('project-solstice-courtyard'), byFile('stage-03')], 5),
    'compare-twilight': findWork(works, [byFile('stage-04-finished-lotus'), byFile('00-lotus-landmark')], 0),
    'stack-0': findWork(works, [byFile('arch-coastal-terrace'), byFile('aurora-villa')], 7),
    'stack-1': findWork(works, [byFile('arch-desert-monolith'), byFile('solstice-courtyard')], 6),
    'stack-2': findWork(works, [byFile('stage-04-finished-lotus'), byFile('00-lotus-landmark')], 0),
    'stack-3': findWork(works, [byFile('project-solstice-courtyard'), byFile('hero-pavilion')], 5),
  };

  // Fill `[data-asset-slot]` <img> elements
  document.querySelectorAll('[data-asset-slot]').forEach((el) => {
    const slotKey = el.getAttribute('data-asset-slot');
    const work = slotMap[slotKey];
    if (!work) return;

    if (el.tagName === 'IMG') {
      el.src = work.src;
      if (!el.alt) el.alt = `${work.title} — ${work.location}`;
    } else {
      const img = el.querySelector('img');
      if (img) {
        img.src = work.src;
        if (!img.alt) img.alt = `${work.title} — ${work.location}`;
      }
    }
  });

  // Fill T04 filmstrip cards (`[data-work-slot="filmstrip-0..3"]`) without disturbing existing button/layout DOM
  document.querySelectorAll('[data-work-slot]').forEach((card) => {
    const slotKey = card.getAttribute('data-work-slot');
    const work = slotMap[slotKey];
    if (!work) return;

    const img = card.querySelector('img');
    if (img) {
      img.src = work.src;
      img.alt = `${work.title} — ${work.location}`;
    }

    const actionBtn = card.querySelector('[data-lightbox-src]');
    if (actionBtn) {
      actionBtn.setAttribute('data-lightbox-src', work.src);
      actionBtn.setAttribute('data-lightbox-title', work.title);
      actionBtn.setAttribute('data-lightbox-meta', `${work.location} · ${work.categoryLabel} · ${work.area} · ${work.year}`);
    }
  });
}

/**
 * T11 — Complete 12+ Works Archive Grid & Keyboard-Navigable Lightbox Modal
 */
export function initPortfolio({ manifest, lenis }) {
  const works = extractWorks(manifest);
  populateSectionSlots(works);

  const archiveGrid = document.getElementById('archiveGrid');
  const archiveCount = document.getElementById('archiveCount');
  const filterBtns = Array.from(document.querySelectorAll('.archive-filter-btn[data-filter]'));

  const modal = document.getElementById('lightboxModal');
  const lbClose = document.getElementById('lightboxClose');
  const lbPrev = document.getElementById('lightboxPrev');
  const lbNext = document.getElementById('lightboxNext');
  const lbImg = document.getElementById('lightboxImg');
  const lbIndex = document.getElementById('lightboxIndex');
  const lbTitle = document.getElementById('lightboxTitle');
  const lbMeta = document.getElementById('lightboxMeta');

  let activeWorks = [...works];
  let currentLightboxIdx = 0;

  function openLightbox(index, customList = null) {
    if (!modal) return;
    if (customList && customList.length) {
      activeWorks = customList;
    }
    if (!activeWorks.length) return;

    currentLightboxIdx = ((index % activeWorks.length) + activeWorks.length) % activeWorks.length;
    renderLightboxItem();

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    lenis?.stop?.();
  }

  function closeLightbox() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    lenis?.start?.();
  }

  function stepLightbox(delta) {
    if (!activeWorks.length) return;
    currentLightboxIdx = ((currentLightboxIdx + delta) % activeWorks.length + activeWorks.length) % activeWorks.length;
    renderLightboxItem();
  }

  function renderLightboxItem() {
    const item = activeWorks[currentLightboxIdx];
    if (!item) return;

    if (lbImg) {
      lbImg.src = item.src;
      lbImg.alt = item.title;
      gsap.fromTo(lbImg, { opacity: 0.35, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out' });
    }
    if (lbIndex) {
      lbIndex.textContent = `${String(currentLightboxIdx + 1).padStart(2, '0')} / ${String(activeWorks.length).padStart(2, '0')}`;
    }
    if (lbTitle) lbTitle.textContent = item.title;
    if (lbMeta) {
      lbMeta.textContent = [item.location, item.year, item.area, item.categoryLabel].filter(Boolean).join(' · ');
    }
  }

  function renderArchive(filter = 'all') {
    if (!archiveGrid) return;
    const filtered = filter === 'all' ? works : works.filter((w) => w.category === filter);
    activeWorks = filtered.length ? filtered : works;

    if (archiveCount) {
      archiveCount.textContent = `${String(filtered.length).padStart(2, '0')} WORKS`;
    }

    archiveGrid.innerHTML = '';
    const fragment = document.createDocumentFragment();

    filtered.forEach((work, idx) => {
      const card = document.createElement('article');
      card.className = 'archive-card';
      card.setAttribute('data-category', work.category);
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `Inspect ${work.title}`);

      card.innerHTML = `
        <div class="archive-card-media">
          <img class="archive-card-img" src="${work.src}" alt="${work.title} — ${work.location}" loading="lazy" decoding="async" />
          <span class="archive-card-badge">${String(idx + 1).padStart(2, '0')} · ${work.categoryLabel}</span>
        </div>
        <div class="archive-card-body">
          <div class="archive-card-meta">
            <span>${work.location}</span>
            <span>${work.year} · ${work.area}</span>
          </div>
          <h3 class="archive-card-title">${work.title}</h3>
          <p class="archive-card-sub">${work.description || `${work.categoryLabel} · ${work.location}`}</p>
        </div>
      `;

      const openCurrent = () => openLightbox(idx, filtered);
      card.addEventListener('click', openCurrent);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openCurrent();
        }
      });

      fragment.appendChild(card);
    });

    archiveGrid.appendChild(fragment);

    const cards = archiveGrid.querySelectorAll('.archive-card');
    if (cards.length) {
      gsap.fromTo(
        cards,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.45, stagger: 0.035, ease: 'power2.out', clearProps: 'transform' }
      );
    }

    ScrollTrigger.refresh();
  }

  // Category filters
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-filter') || 'all';
      filterBtns.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle('is-active', isActive);
        b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
      renderArchive(filter);
    });
  });

  // Wire any static `[data-lightbox-src]` triggers (e.g., T04 Filmstrip cards)
  document.querySelectorAll('[data-lightbox-src]').forEach((el) => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => {
      const src = el.getAttribute('data-lightbox-src');
      const idx = works.findIndex((w) => w.src === src || w.rawSrc === src);
      if (idx >= 0) {
        openLightbox(idx, works);
      } else if (src) {
        openLightbox(0, [
          {
            src: resolvePath(src),
            title: el.getAttribute('data-lightbox-title') || 'Architectural Work',
            location: el.getAttribute('data-lightbox-meta') || '',
            year: '',
            area: '',
            categoryLabel: '',
          },
        ]);
      }
    });
  });

  // Lightbox controls & keyboard navigation
  lbClose?.addEventListener('click', closeLightbox);
  lbPrev?.addEventListener('click', () => stepLightbox(-1));
  lbNext?.addEventListener('click', () => stepLightbox(1));

  modal?.addEventListener('click', (e) => {
    if (e.target === modal || e.target.classList.contains('lightbox-backdrop')) {
      closeLightbox();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (!modal || !modal.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') stepLightbox(-1);
    else if (e.key === 'ArrowRight') stepLightbox(1);
  });

  // Initial render of all works
  renderArchive('all');
}
