import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * T03 — 2D Shadow Crane Lifting the Page
 * In index.html, #craneCableLeft/Right (y1=134 -> y2=196), #craneHookBlock,
 * and #craneSpreader (y~245) are authored at their FINAL HOISTED position.
 * We start with the trolley offset along the jib, cables extended down toward
 * the lower viewport, and #liftedPagePanel staged below (yPercent: 95), then
 * scrub smoothly into centered hoisted equilibrium with damped pendulum sway.
 */
export function initCraneTransition() {
  const section = document.getElementById('sec-crane-lift');
  if (!section) return;

  const panel = document.getElementById('liftedPagePanel');
  const craneShadow = document.getElementById('craneShadow');
  const trolleyGroup = document.getElementById('craneTrolleyGroup');
  const cablesGroup = document.getElementById('craneCablesGroup');
  const cableLeft = document.getElementById('craneCableLeft');
  const cableRight = document.getElementById('craneCableRight');
  const hookBlock = document.getElementById('craneHookBlock');
  const spreader = document.getElementById('craneSpreader');
  const hookHeightEl = document.getElementById('craneHookHeight');

  // Authored final hoisted SVG coordinates (from index.html #craneSvg viewBox 0 0 1440 800)
  const finalCableY2 = cableLeft ? Number(cableLeft.getAttribute('y2') || 196) : 196;
  const extendedDrop = 360; // SVG units lower at start of hoist
  const startCableY2 = finalCableY2 + extendedDrop;

  // Initial staged positions (before hoist)
  if (panel) {
    gsap.set(panel, {
      yPercent: 95,
      rotation: -1.5,
      transformOrigin: '50% 0%',
      force3D: true,
    });
  }

  if (trolleyGroup) {
    gsap.set(trolleyGroup, { x: -110 });
  }

  if (cableLeft && cableRight) {
    cableLeft.setAttribute('y2', String(startCableY2));
    cableRight.setAttribute('y2', String(startCableY2));
  }

  const hookElements = [hookBlock, spreader].filter(Boolean);
  if (hookElements.length) {
    gsap.set(hookElements, { y: extendedDrop });
  } else if (cablesGroup) {
    gsap.set(cablesGroup, { y: extendedDrop });
  }

  if (craneShadow) {
    gsap.set(craneShadow, { x: -42, y: 14, opacity: 0.11, scale: 1.02 });
  }

  const state = {
    progress: 0,
  };

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.5,
      invalidateOnRefresh: true,
    },
  });

  // Phase 1 (0.0 -> 0.20): Trolley glides horizontally along jib into center hoist alignment
  if (trolleyGroup) {
    tl.to(
      trolleyGroup,
      {
        x: 0,
        duration: 0.2,
        ease: 'power2.inOut',
      },
      0
    );
  }

  // Soft 2D cast shadow shifts in realistic opposite parallax throughout the lift
  if (craneShadow) {
    tl.to(
      craneShadow,
      {
        x: 24,
        y: -10,
        opacity: 0.2,
        scale: 0.99,
        duration: 0.88,
        ease: 'none',
      },
      0
    );
  }

  // Phase 2 (0.14 -> 0.84): Twin steel hoist cables tautly retract & lift #liftedPagePanel into center frame
  if (cableLeft && cableRight) {
    tl.to(
      [cableLeft, cableRight],
      {
        attr: { y2: finalCableY2 },
        duration: 0.7,
        ease: 'power2.out',
      },
      0.14
    );
  }

  if (hookElements.length) {
    tl.to(
      hookElements,
      {
        y: 0,
        duration: 0.7,
        ease: 'power2.out',
      },
      0.14
    );
  } else if (cablesGroup) {
    tl.to(
      cablesGroup,
      {
        y: 0,
        duration: 0.7,
        ease: 'power2.out',
      },
      0.14
    );
  }

  if (panel) {
    tl.to(
      panel,
      {
        yPercent: 0,
        duration: 0.7,
        ease: 'power2.out',
      },
      0.14
    );

    // Subtle damped pendulum sway as panel rises & settles into architectural equilibrium
    tl.to(
      panel,
      {
        rotation: 0.85,
        duration: 0.26,
        ease: 'sine.inOut',
      },
      0.2
    )
      .to(
        panel,
        {
          rotation: -0.32,
          duration: 0.22,
          ease: 'sine.inOut',
        },
        0.46
      )
      .to(
        panel,
        {
          rotation: 0,
          duration: 0.22,
          ease: 'power2.out',
        },
        0.68
      );
  }

  // Live hook elevation readout (00.0m -> 24.8m)
  tl.to(
    state,
    {
      progress: 1,
      duration: 1,
      ease: 'none',
      onUpdate: () => {
        if (!hookHeightEl) return;
        const liftP = Math.max(0, Math.min(1, (state.progress - 0.14) / 0.7));
        const meters = liftP * 24.8;
        hookHeightEl.textContent = `${meters.toFixed(1).padStart(4, '0')}m`;
      },
    },
    0
  );
}
