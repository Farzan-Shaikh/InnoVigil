import { useEffect, useRef } from 'react';
import Section from '../ui/Section.jsx';
import Heading from '../ui/Heading.jsx';
import { technologyPartners } from '../../content/technologyPartners.js';
import { observeInView } from '../../hooks/useInView.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';

const DIR = '/images/partners';
// The camera turning from three-quarter view to face the viewer: 30 stills of the
// site's 3D model, 4 × 4 per sheet. FRONT is the last pose again at high resolution,
// for the zoom. All share one 4:3 framing.
const SHEETS = [`${DIR}/lens-turn-1.webp`, `${DIR}/lens-turn-2.webp`];
const FRONT = `${DIR}/lens-front.webp`;
const FRAMES = 30;
const FRAME_W = 720;
const FRAME_H = 540;
// Centre and radius of the lens glass in FRONT, as fractions of its width / height / width.
const LENS = { x: 0.5005, y: 0.4405, r: 0.0645 };

const clamp01 = (n) => Math.min(1, Math.max(0, n));
const mix = (a, b, t) => a + (b - a) * t;
const part = (p, from, to) => clamp01((p - from) / (to - from));
const ease = (t) => t * t * (3 - 2 * t);

/**
 * "Lens": the section holds still for a few screens while the scroll drives one
 * continuous shot. The camera turns to face the viewer, the view goes in through
 * its lens, and the partner logos come up one by one inside.
 *
 * Every frame is computed from the scroll position alone (no timers, no easing
 * over time), so the shot stops with the page and runs backwards on the way up.
 * The camera is drawn on one viewport-sized canvas, which stays sharp at any zoom.
 * With reduced motion the section is an ordinary block with every logo in place.
 */
export default function TechnologyPartnersLens({
  heading = technologyPartners.heading,
  brands = technologyPartners.brands,
  id = 'technology-partners-title',
}) {
  const sectionRef = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (reduced || !section) return undefined;
    const find = (name) => section.querySelector(`.lens-${name}`);
    const [stage, view, canvas, glass, rings, title, grid] = ['stage', 'view', 'canvas', 'glass', 'rings', 'title', 'grid'].map(find);
    const tiles = [...grid.children];
    const ctx = canvas.getContext('2d');
    const box = { w: 0, h: 0, top: 0, cam: 0, zoom: 1, travel: 1, from: [] };
    let sheets = [];
    let front = null;
    let raf = 0;
    let drawn = -1;

    const measure = () => {
      box.w = view.clientWidth;
      box.h = view.clientHeight;
      box.travel = Math.max(1, section.offsetHeight - stage.offsetHeight);
      box.top = title.offsetTop + title.offsetHeight;
      box.cam = Math.min(box.w * 1.05, (box.h - box.top) * 1.2);
      // Just enough zoom for the glass to cover the whole stage.
      box.zoom = (Math.hypot(box.w, stage.offsetHeight) * 0.56) / (LENS.r * box.cam);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(box.w * dpr);
      canvas.height = Math.round(stage.offsetHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingQuality = 'high';
      // From the centre of the view to each tile's own place (offsets ignore transforms).
      box.from = tiles.map((el) => [
        box.w / 2 - (grid.offsetLeft + el.offsetLeft + el.offsetWidth / 2),
        box.h / 2 - (grid.offsetTop + el.offsetTop + el.offsetHeight / 2),
      ]);
      drawn = -1;
    };

    const drawCamera = (p) => {
      ctx.clearRect(0, 0, box.w, stage.offsetHeight);
      if (p >= 0.54) return; // behind the glass
      const turn = ease(part(p, 0, 0.26));
      const z = part(p, 0.18, 0.5);
      const zoom = box.zoom ** (z * z * (1.6 - 0.6 * z));
      canvas.dataset.zoom = zoom.toFixed(2);
      const w = box.cam * zoom;
      const h = w * (FRAME_H / FRAME_W);
      const x = box.w / 2 - w * mix(0.5, LENS.x, turn);
      // Starts centred in the space below the heading, ends with the lens at the centre of the view.
      const y = mix((box.top + box.h) / 2, box.h / 2, turn) - h * mix(0.46, LENS.y, turn);
      if (turn === 1 && front) {
        ctx.drawImage(front, x, y, w, h);
        // Up close the glass is drawn as a shape, so its edge stays sharp.
        const near = part(zoom, 2, 5);
        if (near > 0) {
          const r = LENS.r * w * 1.015;
          const [cx, cy] = [box.w / 2, box.h / 2];
          const fill = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.45, r * 0.05, cx, cy, r);
          fill.addColorStop(0, '#16345c');
          fill.addColorStop(0.5, '#071222');
          fill.addColorStop(1, '#010205');
          ctx.globalAlpha = near;
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        return;
      }
      const frame = Math.round(turn * (FRAMES - 1));
      const sheet = sheets[frame >> 4];
      const cell = frame & 15;
      if (sheet) ctx.drawImage(sheet, (cell & 3) * FRAME_W, (cell >> 2) * FRAME_H, FRAME_W, FRAME_H, x, y, w, h);
    };

    const draw = () => {
      raf = 0;
      const p = clamp01(-section.getBoundingClientRect().top / box.travel);
      if (p === drawn) return;
      drawn = p;
      section.dataset.progress = p.toFixed(3);
      drawCamera(p);
      const inside = part(p, 0.44, 0.51);
      glass.style.opacity = inside;
      rings.style.opacity = inside;
      rings.style.transform = `scale(${mix(0.5, 1, ease(part(p, 0.44, 0.7)))}) rotate(${p * 220}deg)`;
      title.style.opacity = 1 - part(p, 0.2, 0.28) + part(p, 0.48, 0.54);
      const arrived = part(p, 0.5, 0.9) * (tiles.length + 0.6);
      tiles.forEach((el, i) => {
        const t = ease(clamp01(arrived - i));
        el.style.opacity = t;
        el.style.transform = t === 1 ? 'none' : `translate3d(${box.from[i][0] * (1 - t)}px, ${box.from[i][1] * (1 - t)}px, 0) scale(${mix(0.1, 1, t)})`;
        el.toggleAttribute('data-arriving', t > 0.05 && t < 1);
      });
    };
    const schedule = () => {
      raf ||= requestAnimationFrame(draw);
    };
    const resize = () => {
      measure();
      schedule();
    };

    // The stills load when the section is about two screens away.
    let gone = false;
    const load = async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return img;
    };
    const stopWatching = observeInView(section, { rootMargin: '200% 0px' }, () => {
      const show = (assign) => (img) => {
        if (gone) return;
        assign(img);
        drawn = -1;
        schedule();
      };
      const ignore = () => {}; // a missing still leaves the logos, which do not need it
      SHEETS.forEach((src, i) => load(src).then(show((img) => (sheets[i] = img)), ignore));
      load(FRONT).then(show((img) => (front = img)), ignore);
    });

    measure();
    draw();
    const observer = new ResizeObserver(resize);
    observer.observe(view);
    observer.observe(grid);
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      gone = true;
      sheets = [];
      stopWatching();
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      cancelAnimationFrame(raf);
      for (const el of [glass, rings, title, ...tiles]) el.removeAttribute('style');
      tiles.forEach((el) => el.removeAttribute('data-arriving'));
      delete section.dataset.progress;
    };
  }, [reduced, brands.length]);

  return (
    <Section
      ref={sectionRef}
      orbs="off"
      className="lens bg-navy-975"
      aria-labelledby={id}
      data-section="technology-partners"
      data-stage-cover=""
      data-static={reduced ? '' : undefined}
    >
      <div className="lens-stage">
        {reduced ? null : (
          <>
            <canvas className="lens-canvas" aria-hidden="true" />
            <div className="lens-glass" aria-hidden="true" />
          </>
        )}
        <div className="lens-view">
          {reduced ? null : (
            <div className="lens-rings" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
          )}
          <div className="lens-title">
            <Heading id={id} text={heading} size="sm" className="text-center" />
          </div>
          <ul className="lens-grid" aria-labelledby={id}>
            {brands.map(({ id: brandId, name, logo }) => (
              <li key={brandId} className="lens-tile">
                <img
                  src={logo.src}
                  width={logo.width}
                  height={logo.height}
                  alt={`${name} logo`}
                  decoding="async"
                  fetchPriority="low"
                  draggable="false"
                  style={{ '--logo-w': `${logo.displayWidth}px` }}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}
