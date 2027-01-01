import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const FLOOR_SPECS = {
  L01: {
    code: 'L01',
    name: 'Reflecting Plinth & Arrival Court',
    desc: 'Monolithic basalt arrival plinth hovering 120mm above a thermal mirror basin that cools summer breezes before entering the main sanctuary.',
    area: '1,420 sqm',
    height: '4.6 meters',
    material: 'Honed Basalt & Architectural Concrete',
    span: '18.0 meters',
  },
  L02: {
    code: 'L02',
    name: 'Acoustic Mezzanine & Concourse',
    desc: 'Perimeter reception deck framed by deep travertine acoustic baffles and calm reflected water light across the soffit.',
    area: '1,180 sqm',
    height: '4.8 meters',
    material: 'Roman Travertine & Low-Iron Glass',
    span: '21.4 meters',
  },
  L03: {
    code: 'L03',
    name: 'Private Drafting Atelier & Archive',
    desc: 'Radial design workshop and structural model library anchored to the post-tensioned ring beam transfer plate.',
    area: '940 sqm',
    height: '5.0 meters',
    material: 'Board-Formed White Concrete & Bronze',
    span: '24.2 meters',
  },
  L04: {
    code: 'L04',
    name: 'Cantilevered Gallery Deck',
    desc: 'Column-free primary exhibition floor suspended from the radial concrete rib ring, bathed in diffused northern skylight reflected off honed white travertine.',
    area: '680 sqm',
    height: '5.4 meters',
    material: 'Honed Pentelic Marble',
    span: '26.8 meters',
  },
  L05: {
    code: 'L05',
    name: 'Monograph Sky Library',
    desc: 'Quiet timber-lined architectural reading sanctuary opening onto panoramic views between curving petal ribs.',
    area: '560 sqm',
    height: '4.8 meters',
    material: 'Smoked Cedar & Brushed Limestone',
    span: '20.5 meters',
  },
  L06: {
    code: 'L06',
    name: 'Solar Horizon Observatory',
    desc: 'Elevated contemplation terrace enclosed by curved low-iron structural glass calibrated to solstice sun azimuths.',
    area: '440 sqm',
    height: '5.2 meters',
    material: 'Structural Glass & Patina Copper',
    span: '17.6 meters',
  },
  L07: {
    code: 'L07',
    name: 'Acoustic Shell Crown',
    desc: 'Upper compression chamber where nine converging thin-shell petals lock into the central tension ring.',
    area: '320 sqm',
    height: '6.0 meters',
    material: 'Post-Tensioned White Shell Concrete',
    span: '14.8 meters',
  },
  L08: {
    code: 'L08',
    name: 'Zenith Solar Oculus',
    desc: 'Crowning glazed lantern at +34.2m apex channeling a disciplined shaft of zenithal daylight down through the entire vertical core.',
    area: '190 sqm',
    height: '7.2 meters',
    material: 'Pentelic Marble & Triple-Laminated Glass',
    span: '11.2 meters',
  },
};

const TYPOLOGY_RATES = {
  residence: { label: 'Private Residence', ratePerSqm: 4800, monthsBase: 16, cert: 'LEED Platinum · Net-Zero Ready' },
  cultural: { label: 'Cultural Museum', ratePerSqm: 6400, monthsBase: 24, cert: 'LEED Platinum · Museum Grade' },
  pavilion: { label: 'Shell Pavilion', ratePerSqm: 5800, monthsBase: 18, cert: 'Living Building Petal · Passive' },
  tower: { label: 'Landmark Tower', ratePerSqm: 6100, monthsBase: 30, cert: 'LEED Platinum · WELL Gold' },
};

const MATERIAL_MULTIPLIERS = {
  marble: { label: 'Marble & Shell', mult: 1.18, carbon: 'Low-Carbon White Cement' },
  concrete: { label: 'Cast Concrete', mult: 1.0, carbon: 'Geopolymer Concrete' },
  timber: { label: 'Coastal Timber', mult: 1.06, carbon: 'Carbon-Negative Seasoned Timber' },
  glass: { label: 'Low-Iron Glass', mult: 1.14, carbon: 'Triple-Glazed Solar Envelope' },
};

/**
 * T01 — Waterfront Villa Opening + 2D Heavy-Lift Helicopter Page Lift
 * Choreographs a 2D architectural silhouette skycrane descending into hover,
 * locking twin sling cables onto #heroLiftSheet's steel lifting lugs, and
 * hoisting the entire opening page smoothly upward to reveal the studio underlay.
 */
function initHero() {
  const section = document.getElementById('sec-hero-lift');
  const liftSheet = document.getElementById('heroLiftSheet');
  const heroImage = document.getElementById('heroImage');
  const lines = Array.from(document.querySelectorAll('#sec-hero-lift .hero-line-text'));
  const fades = Array.from(document.querySelectorAll('#sec-hero-lift .hero-fade'));
  const scrollCue = document.getElementById('heroScrollCue');

  // 2D Heavy-Lift Helicopter SVG & telemetry targets
  const heliSvg = document.getElementById('heroHeliSvg');
  const heliRig = document.getElementById('heliRig');
  const heliSlingGroup = document.getElementById('heliSlingGroup');
  const cableLeft = document.getElementById('heliCableLeft');
  const cableRight = document.getElementById('heliCableRight');
  const cableLeftFine = document.getElementById('heliCableLeftFine');
  const cableRightFine = document.getElementById('heliCableRightFine');
  const pinLeft = document.getElementById('heliPinLeft');
  const pinRight = document.getElementById('heliPinRight');
  const heliMainRotor = document.getElementById('heliMainRotor');
  const heliTailRotor = document.getElementById('heliTailRotor');
  const heliDownwash = document.getElementById('heliDownwash');
  const heliShadow = document.getElementById('heroHeliShadow');
  const heliShadowRig = document.getElementById('heliShadowRig');
  const heliAltitudeEl = document.getElementById('heliAltitude');
  const underlayInner = section?.querySelector('.hero-underlay-inner');

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Set initial hidden state for masked entrance
  if (lines.length) {
    gsap.set(lines, { yPercent: 110, opacity: 0 });
  }
  if (fades.length) {
    gsap.set(fades, { y: 22, opacity: 0 });
  }
  if (scrollCue) {
    gsap.set(scrollCue, { opacity: 0, y: 12 });
  }

  // Continuous live rotor spin & downwash airflow (active whenever helicopter is in view)
  if (!prefersReduced) {
    if (heliMainRotor) {
      gsap.to(heliMainRotor, {
        scaleX: 0.14,
        transformOrigin: '50% 50%',
        duration: 0.095,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }
    if (heliTailRotor) {
      gsap.to(heliTailRotor, {
        rotation: 360,
        transformOrigin: '50% 50%',
        duration: 0.22,
        repeat: -1,
        ease: 'none',
      });
    }
    if (heliDownwash) {
      gsap.to(heliDownwash, {
        y: 6,
        opacity: 0.38,
        duration: 0.28,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }
  }

  // Scroll-scrubbed 2D Heavy-Lift Helicopter Page Lift choreography
  if (section && liftSheet) {
    // Stage initial positions so scroll 0% is a pristine full-bleed waterfront villa
    gsap.set(liftSheet, {
      yPercent: 0,
      scale: 1,
      rotation: 0,
      borderRadius: '0px',
      transformOrigin: '50% 0%',
      force3D: true,
    });

    if (heliSvg) {
      gsap.set(heliSvg, { yPercent: 0, force3D: true });
    }
    if (heliRig) {
      gsap.set(heliRig, {
        x: 280,
        y: -240,
        rotation: -6,
        transformOrigin: '50% 50%',
        opacity: 0,
      });
    }

    // Animate sling cables purely via SVG line endpoints (attr: x2/y2) from winch (720, 212)
    // to lugs (388, 296) and (1052, 296) — immune to svgOrigin refresh matrix drift!
    const leftCables = [cableLeft, cableLeftFine].filter(Boolean);
    const rightCables = [cableRight, cableRightFine].filter(Boolean);
    const pins = [pinLeft, pinRight].filter(Boolean);

    if (heliSlingGroup) {
      gsap.set(heliSlingGroup, { opacity: 0 });
    }
    if (leftCables.length) {
      gsap.set(leftCables, { attr: { x2: 720, y2: 212 } });
    }
    if (rightCables.length) {
      gsap.set(rightCables, { attr: { x2: 720, y2: 212 } });
    }
    if (pins.length) {
      gsap.set(pins, { opacity: 0 });
    }

    if (heliShadow) {
      gsap.set(heliShadow, { xPercent: 0, yPercent: 0, force3D: true });
    }
    if (heliShadowRig) {
      gsap.set(heliShadowRig, {
        x: 240,
        y: -200,
        opacity: 0,
      });
    }
    if (underlayInner) {
      gsap.set(underlayInner, { y: 30, opacity: 0.25, scale: 0.96 });
    }

    const telemetry = { progress: 0 };

    const tlLift = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.45,
      },
    });

    // PHASE 1 (0.00 -> 0.28): Sheet frames down to 0.88 scale @ yPercent 37 (lugs align with x=388/1052, y=296)
    // while the 2D heavy-lift helicopter descends from upper-right into center hover and locks sling cables.
    tlLift.to(
      liftSheet,
      {
        scale: 0.88,
        yPercent: 37,
        borderRadius: '6px',
        duration: 0.26,
        ease: 'power2.inOut',
      },
      0
    );

    if (heliRig) {
      tlLift.to(
        heliRig,
        {
          x: 0,
          y: 0,
          rotation: 0,
          opacity: 1,
          duration: 0.24,
          ease: 'power2.out',
        },
        0.02
      );
    }

    if (heliShadowRig) {
      tlLift.to(
        heliShadowRig,
        {
          x: 0,
          y: 0,
          opacity: 1,
          duration: 0.24,
          ease: 'power2.out',
        },
        0.02
      );
    }

    // Twin angled steel hoist cables extend tautly from winch (720, 212) onto the terracotta lifting lugs
    if (heliSlingGroup) {
      tlLift.to(
        heliSlingGroup,
        {
          opacity: 1,
          duration: 0.04,
          ease: 'none',
        },
        0.17
      );
    }
    if (leftCables.length) {
      tlLift.to(
        leftCables,
        {
          attr: { x2: 388, y2: 296 },
          duration: 0.1,
          ease: 'power2.out',
        },
        0.18
      );
    }
    if (rightCables.length) {
      tlLift.to(
        rightCables,
        {
          attr: { x2: 1052, y2: 296 },
          duration: 0.1,
          ease: 'power2.out',
        },
        0.18
      );
    }
    if (pins.length) {
      tlLift.to(
        pins,
        {
          opacity: 1,
          duration: 0.04,
          ease: 'power2.out',
        },
        0.25
      );
    }

    // PHASE 2 & 3 (0.30 -> 0.94): Coupled upward climb — helicopter & sheet move together by the EXACT
    // same yPercent (-145%) so the shackle pins stay pixel-locked to the lifting lugs throughout the lift!
    if (heliRig) {
      // Subtle forward cyclic pitch as heavy lift torque engages, leveling out during ascent
      tlLift
        .to(
          heliRig,
          {
            rotation: -2.4,
            duration: 0.14,
            ease: 'sine.inOut',
          },
          0.3
        )
        .to(
          heliRig,
          {
            rotation: -0.8,
            duration: 0.48,
            ease: 'sine.out',
          },
          0.44
        );
    }

    if (heliSvg) {
      tlLift.to(
        heliSvg,
        {
          yPercent: -145,
          duration: 0.64,
          ease: 'power1.inOut',
        },
        0.3
      );
    }

    tlLift.to(
      liftSheet,
      {
        yPercent: -108, // 37 - 145 = -108 (exact lockstep delta with #heroHeliSvg)
        duration: 0.64,
        ease: 'power1.inOut',
      },
      0.3
    );

    // Subtle damped architectural weight sway on the suspended sheet during lift
    tlLift
      .to(
        liftSheet,
        {
          rotation: 0.45,
          duration: 0.18,
          ease: 'sine.inOut',
        },
        0.3
      )
      .to(
        liftSheet,
        {
          rotation: -0.28,
          duration: 0.24,
          ease: 'sine.inOut',
        },
        0.48
      )
      .to(
        liftSheet,
        {
          rotation: 0,
          duration: 0.22,
          ease: 'power2.out',
        },
        0.72
      );

    // Cast shadow drifts upward in realistic depth parallax on the drafting paper wall behind
    if (heliShadow) {
      tlLift.to(
        heliShadow,
        {
          yPercent: -118,
          xPercent: 4,
          opacity: 0.05,
          duration: 0.64,
          ease: 'power1.inOut',
        },
        0.3
      );
    }

    if (heroImage) {
      tlLift.to(heroImage, { scale: 1.08, ease: 'none', duration: 0.92 }, 0.02);
    }

    // Smoothly bring the Studio / About Us drafting underlay into crisp focus as the sheet clears
    if (underlayInner) {
      tlLift.to(
        underlayInner,
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.44,
          ease: 'power2.out',
        },
        0.44
      );
    }

    // Live altitude telemetry HUD readout (00.0M -> 48.0M)
    tlLift.to(
      telemetry,
      {
        progress: 1,
        duration: 1,
        ease: 'none',
        onUpdate: () => {
          if (!heliAltitudeEl) return;
          const p = telemetry.progress;
          let meters = 0;
          if (p <= 0.28) {
            meters = (p / 0.28) * 4.2;
          } else {
            const climbP = Math.min(1, (p - 0.28) / 0.66);
            meters = 4.2 + climbP * 43.8;
          }
          heliAltitudeEl.textContent = `${meters.toFixed(1).padStart(4, '0')}M`;
        },
      },
      0
    );
  }

  function playHeroEntrance() {
    const tl = gsap.timeline();
    if (heroImage) {
      tl.fromTo(
        heroImage,
        { scale: 1.1 },
        { scale: 1.0, duration: 1.35, ease: 'power3.out' },
        0
      );
    }
    if (lines.length) {
      tl.to(
        lines,
        {
          yPercent: 0,
          opacity: 1,
          duration: 1.05,
          stagger: 0.11,
          ease: 'power4.out',
        },
        0.1
      );
    }
    if (fades.length) {
      tl.to(
        fades,
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.08,
          ease: 'power3.out',
        },
        0.42
      );
    }
    if (scrollCue) {
      tl.to(
        scrollCue,
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: 'power2.out',
        },
        0.65
      );
    }
  }

  return { playHeroEntrance };
}

/**
 * T04 — Horizontal Architectural Filmstrip (Pinned vertical-to-horizontal + velocity skew)
 */
function initFilmstrip() {
  const section = document.getElementById('sec-filmstrip');
  const track = document.getElementById('filmstripTrack');
  if (!section || !track) return;

  const cards = Array.from(track.querySelectorAll('.filmstrip-card'));
  const imgs = Array.from(track.querySelectorAll('.filmstrip-img'));
  const progressEl = document.getElementById('filmstripProgress');

  const getScrollDistance = () => {
    const dist = track.scrollWidth - window.innerWidth + 80;
    return Math.max(dist, window.innerWidth * 0.6);
  };

  const skewSetter = cards.length
    ? gsap.quickTo(cards, 'skewX', { duration: 0.35, ease: 'power3.out' })
    : null;

  let skewResetTimer = null;

  const horizontalTween = gsap.to(track, {
    x: () => -getScrollDistance(),
    ease: 'none',
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: () => `+=${getScrollDistance()}`,
      pin: true,
      anticipatePin: 1,
      scrub: 0.6,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        if (progressEl) {
          progressEl.style.transform = `scaleX(${self.progress.toFixed(4)})`;
        }
        if (skewSetter) {
          const velocity = self.getVelocity();
          const clampedSkew = gsap.utils.clamp(-5.5, 5.5, velocity / -420);
          skewSetter(clampedSkew);
          clearTimeout(skewResetTimer);
          skewResetTimer = setTimeout(() => skewSetter(0), 110);
        }
      },
    },
  });

  // Inner image horizontal parallax inside each card (filmstrip-img is 118% wide in CSS)
  imgs.forEach((img) => {
    gsap.fromTo(
      img,
      { xPercent: -11 },
      {
        xPercent: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: img.closest('.filmstrip-card') || img,
          containerAnimation: horizontalTween,
          start: 'left right',
          end: 'right left',
          scrub: true,
        },
      }
    );
  });
}

/**
 * T05 — Split-Screen Opposing Curtain Wipe
 */
function initSplitWipe() {
  const section = document.getElementById('sec-split-wipe');
  const colLeft = document.getElementById('splitColLeft');
  const colRight = document.getElementById('splitColRight');
  if (!section || !colLeft || !colRight) return;

  gsap.fromTo(
    colLeft,
    { yPercent: 8 },
    {
      yPercent: -8,
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.6,
      },
    }
  );

  gsap.fromTo(
    colRight,
    { yPercent: -10 },
    {
      yPercent: 10,
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.6,
      },
    }
  );

  const splitImages = section.querySelectorAll('img');
  splitImages.forEach((img) => {
    gsap.fromTo(
      img,
      { scale: 1.12 },
      {
        scale: 1.0,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );
  });
}

/**
 * T06 — 2D Sliding Architectural Drafting-Door Reveal
 * Parts two 50%-width 2D drafting-paper elevation doors horizontally along steel
 * track rails to unveil the Travertine Courtyard Atrium with live clear-span telemetry.
 */
function initIrisReveal() {
  const section = document.getElementById('sec-iris');
  const doorLeft = document.getElementById('gateDoorLeft');
  const doorRight = document.getElementById('gateDoorRight');
  if (!section || !doorLeft || !doorRight) return;

  const mediaWrap = document.getElementById('gateMediaWrap');
  const irisImage = document.getElementById('irisImage');
  const spanReadout = document.getElementById('gateSpanReadout');
  const overlayContent = section.querySelector('.iris-overlay-content');

  gsap.set([doorLeft, doorRight], { xPercent: 0, force3D: true });
  if (mediaWrap) {
    gsap.set(mediaWrap, { scale: 1.04, force3D: true });
  }
  if (irisImage) {
    gsap.set(irisImage, { scale: 1.12, force3D: true });
  }
  if (overlayContent) {
    gsap.set(overlayContent, { opacity: 0, y: 20 });
  }

  const gateState = { span: 0 };
  const updateReadout = () => {
    if (spanReadout) {
      spanReadout.textContent = `${gateState.span.toFixed(1).padStart(4, '0')}M`;
    }
  };
  updateReadout();

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.45,
    },
  });

  // Slide left & right drafting elevation leaves cleanly apart along the steel rails
  tl.to(
    doorLeft,
    {
      xPercent: -102,
      duration: 0.8,
      ease: 'power2.inOut',
    },
    0.06
  );

  tl.to(
    doorRight,
    {
      xPercent: 102,
      duration: 0.8,
      ease: 'power2.inOut',
    },
    0.06
  );

  // Live clear-opening telemetry synced directly to door leaf travel (00.0M -> 18.4M)
  tl.to(
    gateState,
    {
      span: 18.4,
      duration: 0.8,
      ease: 'power2.inOut',
      onUpdate: updateReadout,
    },
    0.06
  );

  // Subtle architectural plate & photograph scale settle behind the parting doors
  if (mediaWrap) {
    tl.to(
      mediaWrap,
      {
        scale: 1.0,
        duration: 0.86,
        ease: 'power2.out',
      },
      0.06
    );
  }

  if (irisImage) {
    tl.to(
      irisImage,
      {
        scale: 1.0,
        duration: 0.86,
        ease: 'power2.out',
      },
      0.06
    );
  }

  // Reveal gallery-white bottom-left caption plate once doors part past ~45%
  if (overlayContent) {
    tl.to(
      overlayContent,
      {
        opacity: 1,
        y: 0,
        duration: 0.36,
        ease: 'power2.out',
      },
      0.48
    );
  }
}

/**
 * T07 — 8-Slats Architectural Louver Blind Transition
 */
function initLouverTransition() {
  const section = document.getElementById('sec-louvers');
  if (!section) return;

  const slats = Array.from(section.querySelectorAll('.louver-slat'));
  const louverImage = document.getElementById('louverImage');
  const louverContent = section.querySelector('.louver-content');

  if (!slats.length) return;

  gsap.set(slats, { scaleX: 1, transformOrigin: 'right center' });
  if (louverContent) {
    gsap.set(louverContent, { opacity: 0, y: 32 });
  }

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.45,
      invalidateOnRefresh: true,
    },
  });

  tl.to(
    slats,
    {
      scaleX: 0,
      duration: 0.65,
      stagger: 0.055,
      ease: 'power3.inOut',
    },
    0
  );

  if (louverImage) {
    tl.fromTo(
      louverImage,
      { scale: 1.14 },
      { scale: 1.0, duration: 0.95, ease: 'power2.out' },
      0
    );
  }

  if (louverContent) {
    tl.to(
      louverContent,
      {
        opacity: 1,
        y: 0,
        duration: 0.4,
        ease: 'power2.out',
      },
      0.52
    );
  }
}

/**
 * T08 — Daylight-to-Twilight Interactive & Scroll Compare
 */
function initDaylightCompare() {
  const section = document.getElementById('sec-compare');
  const stage = document.getElementById('compareStage');
  const beforeWrap = document.getElementById('compareBeforeWrap');
  if (!section || !stage || !beforeWrap) return;

  const divider = document.getElementById('compareDivider');
  const handle = document.getElementById('compareHandle');
  const range = document.getElementById('compareRange');
  const readout = document.getElementById('compareReadout');

  let userControlled = false;
  let dragging = false;

  function setPosition(pct) {
    const clamped = Math.max(2, Math.min(98, Number(pct)));
    const rightInset = (100 - clamped).toFixed(2);
    beforeWrap.style.clipPath = `inset(0 ${rightInset}% 0 0)`;
    beforeWrap.style.webkitClipPath = `inset(0 ${rightInset}% 0 0)`;

    if (divider) divider.style.left = `${clamped.toFixed(2)}%`;
    if (range && Number(range.value) !== Math.round(clamped)) {
      range.value = String(Math.round(clamped));
    }
    if (readout) {
      readout.textContent = `${Math.round(clamped)}%`;
    }
  }

  setPosition(50);

  // Scroll-scrubbed transition until user manually interacts
  const scrollState = { pct: 22 };
  gsap.to(scrollState, {
    pct: 78,
    ease: 'none',
    scrollTrigger: {
      trigger: section,
      start: 'top 75%',
      end: 'bottom 25%',
      scrub: 0.4,
    },
    onUpdate: () => {
      if (!userControlled) {
        setPosition(scrollState.pct);
      }
    },
  });

  function updateFromClientX(clientX) {
    const rect = stage.getBoundingClientRect();
    if (!rect.width) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    userControlled = true;
    setPosition(pct);
  }

  stage.addEventListener('pointerdown', (e) => {
    dragging = true;
    stage.setPointerCapture?.(e.pointerId);
    updateFromClientX(e.clientX);
  });

  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  });

  const endDrag = () => {
    dragging = false;
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  if (range) {
    range.addEventListener('input', (e) => {
      userControlled = true;
      setPosition(e.target.value);
    });
  }
}

/**
 * T09 — Stacked Full-Bleed Masterpiece Cards
 */
function initStackedCards() {
  const section = document.getElementById('sec-stack');
  if (!section) return;

  const cards = Array.from(section.querySelectorAll('.stack-card'));
  if (cards.length < 2) return;

  cards.forEach((card, idx) => {
    const nextCard = cards[idx + 1];
    if (!nextCard) return;

    const inner = card.querySelector('.stack-card-inner') || card;
    gsap.fromTo(
      inner,
      {
        scale: 1,
        filter: 'brightness(1)',
      },
      {
        scale: 0.92,
        filter: 'brightness(0.68)',
        ease: 'none',
        scrollTrigger: {
          trigger: nextCard,
          start: 'top bottom',
          end: 'top top',
          scrub: true,
        },
      }
    );
  });
}

/**
 * T10 — 2D Structural Blueprint SVG Stroke-Dashoffset Draw + Interactive Floor Picker
 */
function initBlueprint() {
  const section = document.getElementById('sec-blueprint');
  if (!section) return;

  const svg = document.getElementById('blueprintSvg');
  const drawEls = svg ? Array.from(svg.querySelectorAll('.bp-draw')) : [];

  drawEls.forEach((el) => {
    let len = 420;
    try {
      if (typeof el.getTotalLength === 'function') {
        len = Math.ceil(el.getTotalLength()) || 420;
      }
    } catch {
      len = 420;
    }
    gsap.set(el, {
      strokeDasharray: len,
      strokeDashoffset: len,
    });
  });

  if (drawEls.length) {
    gsap.to(drawEls, {
      strokeDashoffset: 0,
      duration: 1.4,
      stagger: 0.045,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: section,
        start: 'top 72%',
        once: true,
      },
    });
  }

  // Interactive floor selector (L01–L08)
  const floorButtons = Array.from(section.querySelectorAll('.floor-btn[data-floor]'));
  const floorHighlights = Array.from(section.querySelectorAll('.bp-floor-highlight[data-floor]'));

  const codeEl = document.getElementById('bpFloorCode');
  const nameEl = document.getElementById('bpFloorName');
  const descEl = document.getElementById('bpFloorDesc');
  const areaEl = document.getElementById('bpFloorArea');
  const heightEl = document.getElementById('bpFloorHeight');
  const materialEl = document.getElementById('bpFloorMaterial');
  const spanEl = document.getElementById('bpFloorSpan');

  function selectFloor(floorKey) {
    const spec = FLOOR_SPECS[floorKey] || FLOOR_SPECS.L01;
    if (!spec) return;

    floorButtons.forEach((btn) => {
      const isMatch = btn.getAttribute('data-floor') === floorKey;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });

    floorHighlights.forEach((hl) => {
      const isMatch = hl.getAttribute('data-floor') === floorKey;
      hl.classList.toggle('is-active', isMatch);
    });

    if (codeEl) codeEl.textContent = spec.code;
    if (nameEl) nameEl.textContent = spec.name;
    if (descEl) descEl.textContent = spec.desc;
    if (areaEl) areaEl.textContent = spec.area;
    if (heightEl) heightEl.textContent = spec.height;
    if (materialEl) materialEl.textContent = spec.material;
    if (spanEl) spanEl.textContent = spec.span;
  }

  floorButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-floor');
      if (key) selectFloor(key);
    });
  });

  floorHighlights.forEach((hl) => {
    hl.style.cursor = 'pointer';
    hl.addEventListener('click', () => {
      const key = hl.getAttribute('data-floor');
      if (key) selectFloor(key);
    });
  });

  // Activate default floor
  const initiallyActive =
    floorButtons.find((b) => b.classList.contains('is-active'))?.getAttribute('data-floor') || 'L04';
  selectFloor(initiallyActive);
}

/**
 * T12 — Commission Feasibility Estimator, Brief Form & Lift Back to Top
 */
function initCommission(lenis) {
  const section = document.getElementById('sec-commission');
  const liftTopBtn = document.getElementById('liftTopBtn');

  if (liftTopBtn) {
    liftTopBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (lenis && typeof lenis.scrollTo === 'function') {
        lenis.scrollTo(0, { duration: 1.75 });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  if (!section) return;

  const typologyBtns = Array.from(section.querySelectorAll('.typology-btn[data-typology]'));
  const materialBtns = Array.from(section.querySelectorAll('.material-btn[data-material]'));
  const areaRange = document.getElementById('estAreaRange');
  const areaValue = document.getElementById('estAreaValue');
  const timelineRange = document.getElementById('estTimelineRange');
  const timelineValue = document.getElementById('estTimelineValue');
  const budgetEl = document.getElementById('estBudget');
  const designPhaseEl = document.getElementById('estDesignPhase');
  const sustainabilityEl = document.getElementById('estSustainability');
  const form = document.getElementById('commissionForm');
  const confirmEl = document.getElementById('commissionConfirm');

  const model = {
    typology:
      typologyBtns.find((b) => b.classList.contains('is-active'))?.getAttribute('data-typology') ||
      typologyBtns[0]?.getAttribute('data-typology') ||
      'residence',
    material:
      materialBtns.find((b) => b.classList.contains('is-active'))?.getAttribute('data-material') ||
      materialBtns[0]?.getAttribute('data-material') ||
      'concrete',
    area: Number(areaRange?.value || 1800),
    months: Number(timelineRange?.value || 24),
  };

  function formatMillions(usd) {
    const m = usd / 1_000_000;
    return `$${m.toFixed(1)}M`;
  }

  function recalculate() {
    const tInfo = TYPOLOGY_RATES[model.typology] || TYPOLOGY_RATES.residence;
    const mInfo = MATERIAL_MULTIPLIERS[model.material] || MATERIAL_MULTIPLIERS.concrete;

    // Fast-track schedule factor if shorter than base timeline
    const scheduleFactor = model.months < tInfo.monthsBase ? 1.12 : 1.0;
    const baseTotal = model.area * tInfo.ratePerSqm * mInfo.mult * scheduleFactor;
    const low = baseTotal * 0.92;
    const high = baseTotal * 1.12;

    if (areaValue) areaValue.textContent = `${model.area.toLocaleString()} sqm`;
    if (timelineValue) timelineValue.textContent = `${model.months} Months`;
    if (budgetEl) budgetEl.textContent = `${formatMillions(low)} – ${formatMillions(high)}`;
    if (designPhaseEl) {
      const designMonths = Math.max(4, Math.round(model.months * 0.28));
      designPhaseEl.textContent = `${designMonths} Months`;
    }
    if (sustainabilityEl) {
      sustainabilityEl.textContent = `${tInfo.cert}`;
    }
  }

  typologyBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-typology');
      if (!val) return;
      model.typology = val;
      typologyBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      recalculate();
    });
  });

  materialBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-material');
      if (!val) return;
      model.material = val;
      materialBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      recalculate();
    });
  });

  if (areaRange) {
    areaRange.addEventListener('input', (e) => {
      model.area = Number(e.target.value);
      recalculate();
    });
  }

  if (timelineRange) {
    timelineRange.addEventListener('input', (e) => {
      model.months = Number(e.target.value);
      recalculate();
    });
  }

  recalculate();

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      const clientName = (formData.get('name') || formData.get('clientName') || 'Client').toString().trim();
      const tInfo = TYPOLOGY_RATES[model.typology] || TYPOLOGY_RATES.residence;

      if (confirmEl) {
        confirmEl.hidden = false;
        confirmEl.classList.add('is-visible');
        const heading = confirmEl.querySelector('strong');
        const body = confirmEl.querySelector('p');
        const summary = `${tInfo.label} (${model.area.toLocaleString()} sqm, ${model.months} months) registered for ${clientName || 'Private Client'}. Our senior partner desk in Mangaluru will respond within 48 hours.`;
        if (heading && body) {
          heading.textContent = 'Dossier Received — Reference #AP-2026-04';
          body.textContent = summary;
        } else {
          confirmEl.textContent = summary;
        }
        gsap.fromTo(confirmEl, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' });
      }
      form.reset();
    });
  }
}

export function initTransitions({ lenis }) {
  const hero = initHero();
  initFilmstrip();
  initSplitWipe();
  initIrisReveal();
  initLouverTransition();
  initDaylightCompare();
  initStackedCards();
  initBlueprint();
  initCommission(lenis);

  return {
    playHeroEntrance: hero.playHeroEntrance,
  };
}
