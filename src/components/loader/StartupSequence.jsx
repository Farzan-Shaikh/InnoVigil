import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import BinaryReveal from '../motion/BinaryReveal.jsx';
import Emblem from '../brand/Emblem.jsx';
import { startScroll, stopScroll } from '../motion/SmoothScroll.jsx';
import { appStore, useAppStore, waitFor } from '../../lib/store.js';
import { gsap } from '../../lib/motion.js';
import { prefersReducedMotion } from '../../hooks/useReducedMotion.js';
import { useStageAnchor } from '../../three/anchors.js';
import CssOrbs from '../../three/CssOrbs.jsx';
import { company } from '../../content/company.js';
import { firstPageReady } from '../motion/PageTransition.jsx';
import { markIntroSeen, shouldPlayIntro } from './introSession.js';

/*
 * Cinematic startup, in order:
 *   1. a deep navy field with slowly drifting metallic blue orbs (CSS until the
 *      WebGL stage draws, then the live orbs behind a transparent overlay)
 *   2. blue and gold binary digits, painted with the very first frame
 *   3. the digits decode into INNOVIGIL TECHNOLOGIES
 *   4. the emblem: 3D when the WebGL stage is ready in time, otherwise the flat <Emblem />
 *   5. INNOVATION MEETS VIGILANCE
 *   6. the text encodes back into digits and the overlay hands over to the page
 * A thin gold line at the foot tracks the real readiness steps.
 *
 * Plays once per browser session. Waits for real readiness (fonts, first page,
 * the WebGL stage's first frames) with a hard cap, never an artificial delay
 * beyond the ~1.9 s choreography. The camera model is not waited for: it is
 * prepared in the background and the page shows its pre-rendered still until
 * the live model is drawn (src/three/CCTVCamera.jsx). Escape skips the
 * sequence; the page underneath is inert while it plays.
 *
 * Smoothness: the digits run in a requestAnimationFrame loop, so the stage's
 * start-up work is kept off the main thread (shader programs linked in the
 * background, the capability probe in a worker: src/three/warmup.js,
 * src/lib/device.js) and the closing fade is a CSS transition, which the
 * compositor runs even while the page underneath renders for the first time.
 */

// Choreography minimum, and a hard cap on waiting for assets. If WebGL is not
// ready by the cap the page is handed over anyway; the stage fades in later.
const MIN_MS = 1900;
const MAX_MS = 3500;
// Closing fade of the overlay (ms) and its ease (cubic out, GSAP's power2.out).
const FADE_MS = 700;
const FADE_REDUCED_MS = 300;
const FADE_EASE = 'cubic-bezier(0.33, 1, 0.68, 1)';
const EMBLEM_EARLIEST = 480;
const EMBLEM_LATEST = 880;
// Digits cycle per character: gold and royal blues.
const TITLE_DIGITS = ['text-gold-500', 'text-blue-300', 'text-gold-300', 'text-blue-500'];
const TAGLINE_DIGITS = ['text-blue-300', 'text-gold-500'];

/** While the sequence plays the page underneath is hidden; keep it out of the tab order and the accessibility tree too. */
function setPageInert(on) {
  const targets = [document.querySelector('.skip-link'), document.querySelector('header'), document.getElementById('main'), document.querySelector('footer')];
  for (const el of targets) {
    if (el) el.inert = on;
  }
}

export default function StartupSequence() {
  const [play] = useState(shouldPlayIntro);
  const [mounted, setMounted] = useState(play);
  const [emblemMode, setEmblemMode] = useState(null); // null | '3d' | 'svg'
  const [taglineOn, setTaglineOn] = useState(false);
  const [progress, setProgress] = useState(0);
  const [announce, setAnnounce] = useState(`Loading ${company.displayName}. Press Escape to skip.`);
  // The CSS backdrop gives way to the WebGL stage once it has drawn (orbs and 3D emblem live there).
  const stageDrawn = useAppStore((s) => s.stage === 'ready');
  const root = useRef(null);
  const title = useRef(null);
  const tagline = useRef(null);
  const emblemSlot = useRef(null);
  const svgEmblem = useRef(null);

  // fill 0.92: the 3D crest's bounding box matches the flat emblem (88 % of the slot height).
  useStageAnchor('intro-emblem', emblemSlot, { group: 'emblem', intro: true, fill: 0.92 });

  useLayoutEffect(() => {
    if (!play) {
      appStore.set({ intro: 'done' });
      return undefined;
    }
    document.documentElement.dataset.intro = 'playing';
    appStore.set({ intro: 'playing' });
    stopScroll('intro');
    setPageInert(true);
    return () => {
      delete document.documentElement.dataset.intro;
      setPageInert(false);
      startScroll('intro');
    };
  }, [play]);

  useEffect(() => {
    if (!play) return undefined;
    let cancelled = false;
    const reduced = prefersReducedMotion();
    const started = performance.now();
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(() => !cancelled && fn(), ms));

    // Real readiness, reported as discrete steps.
    const stageSettled = (s) => s.stage === 'ready' || s.stage === 'failed' || s.stage === 'unsupported';
    const steps = [document.fonts ? document.fonts.ready : Promise.resolve(), firstPageReady(), waitFor(stageSettled)];
    let done = 0;
    steps.forEach((p) =>
      p.then(() => {
        done += 1;
        if (!cancelled) setProgress(done / steps.length);
      }),
    );
    const ready = Promise.race([Promise.all(steps), new Promise((r) => setTimeout(r, MAX_MS))]);

    // Emblem cue: the 3D emblem if the WebGL stage becomes ready inside the
    // window, otherwise the flat emblem at the end of the window.
    let emblemDecided = false;
    const showEmblem3d = () => {
      if (emblemDecided || cancelled) return;
      emblemDecided = true;
      setEmblemMode('3d');
      appStore.set({ introEmblem: true });
    };
    const showEmblemFlat = () => {
      if (emblemDecided) return;
      emblemDecided = true;
      setEmblemMode('svg');
      // The 3D crest is no longer needed before the page appears (src/three/Emblem3D.jsx).
      appStore.set({ introCrest: 'closed' });
    };
    if (reduced) {
      later(showEmblemFlat, 0);
    } else {
      // The stage has drawn and the crest is built and compiled (src/three/Emblem3D.jsx).
      const crestLive = (s) => s.stage === 'ready' && s.crest === 'ready';
      later(() => {
        if (crestLive(appStore.get())) showEmblem3d();
        else waitFor(crestLive, EMBLEM_LATEST).then((ok) => ok && showEmblem3d());
      }, EMBLEM_EARLIEST);
      later(showEmblemFlat, EMBLEM_LATEST);
    }
    later(() => setTaglineOn(true), reduced ? 0 : 1050);

    const minimum = new Promise((r) => setTimeout(r, reduced ? 650 : MIN_MS));
    // Escape skips the sequence at any point.
    let skip;
    const skipped = new Promise((r) => {
      skip = r;
    });
    const onKey = (e) => {
      if (e.key === 'Escape') skip(true);
    };
    window.addEventListener('keydown', onKey);
    Promise.race([Promise.all([ready, minimum]), skipped]).then(async (wasSkipped) => {
      window.removeEventListener('keydown', onKey);
      if (cancelled) return;
      const el = root.current;
      if (!reduced && wasSkipped !== true) {
        title.current?.encode();
        tagline.current?.encode({ delay: 0.05 });
        appStore.set({ introEmblem: false });
        if (svgEmblem.current) gsap.to(svgEmblem.current, { opacity: 0, scale: 0.92, duration: 0.45, ease: 'power3.in' });
        await new Promise((r) => setTimeout(r, 520));
      }
      if (cancelled) return;
      markIntroSeen();
      delete document.documentElement.dataset.intro;
      setPageInert(false);
      startScroll('intro');
      setAnnounce(`${company.displayName} loaded.`);
      appStore.set({ intro: 'done', introEmblem: false });
      if (import.meta.env.DEV) console.info(`[intro] handed over after ${Math.round(performance.now() - started)} ms`);
      if (!el) {
        setMounted(false);
        return;
      }
      // The page is live from this moment: the fading overlay must not swallow clicks.
      el.style.pointerEvents = 'none';
      const ms = reduced ? FADE_REDUCED_MS : FADE_MS;
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        el.removeEventListener('transitionend', onEnd);
        clearTimeout(fallback);
        if (!cancelled) setMounted(false);
      };
      const onEnd = (e) => {
        if (e.target === el && e.propertyName === 'opacity') finish();
      };
      // transitionend does not fire in a background tab or if the transition is cancelled.
      const fallback = setTimeout(finish, ms + 250);
      el.addEventListener('transitionend', onEnd);
      el.style.transition = `opacity ${ms}ms ${FADE_EASE}`;
      el.style.opacity = '0';
    });

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      window.removeEventListener('keydown', onKey);
    };
  }, [play]);

  useEffect(() => {
    if (emblemMode !== 'svg' || !svgEmblem.current) return;
    gsap.fromTo(
      svgEmblem.current,
      { opacity: 0, scale: 0.86, rotateY: -50 },
      { opacity: 1, scale: 1, rotateY: 0, duration: 1.2, ease: 'expo.out', transformPerspective: 600 },
    );
  }, [emblemMode]);

  if (!mounted) return null;

  return (
    <div
      ref={root}
      role="status"
      aria-live="polite"
      aria-label={`${company.displayName}. ${company.tagline}`}
      data-startup=""
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden text-paper"
    >
      <span className="sr-only">{announce}</span>
      <div
        aria-hidden="true"
        data-startup-backdrop=""
        className="absolute inset-0 bg-navy-950 transition-opacity duration-700 ease-out"
        style={{ opacity: stageDrawn ? 0 : 1 }}
      >
        <CssOrbs preset="hero" drift />
      </div>
      <div className="shell relative flex flex-col items-center text-center" aria-hidden="true">
        <div ref={emblemSlot} className="relative mb-8 size-[clamp(6.5rem,17vh,10rem)] md:mb-10">
          {emblemMode === 'svg' ? (
            <div ref={svgEmblem} className="absolute inset-0 flex items-center justify-center" style={{ opacity: 0 }}>
              <Emblem className="h-[88%] w-auto" />
            </div>
          ) : null}
        </div>
        <BinaryReveal
          ref={title}
          as="div"
          lines={['InnoVigil', 'Technologies']}
          trigger="mount"
          initial="binary"
          delay={0.05}
          stagger={46}
          scramble={430}
          digitClassName={TITLE_DIGITS}
          // "InnoVigil" keeps its brand spelling; the small tracked subtitle is set in capitals, as in the logo.
          className="type-display text-[clamp(2.6rem,9vw,7.5rem)] leading-[0.95]"
          lineClassName="[&:nth-child(2)]:mt-[0.22em] [&:nth-child(2)]:font-sans [&:nth-child(2)]:text-[0.3em] [&:nth-child(2)]:font-semibold [&:nth-child(2)]:uppercase [&:nth-child(2)]:tracking-[0.4em] [&:nth-child(2)]:text-slate-300"
        />
        <div className="mt-8 min-h-[1.2em] md:mt-10">
          {taglineOn ? (
            <BinaryReveal
              ref={tagline}
              as="p"
              text="Innovation meets vigilance"
              trigger="mount"
              stagger={22}
              scramble={240}
              digitClassName={TAGLINE_DIGITS}
              className="font-sans text-[0.8125rem] font-medium uppercase tracking-[0.32em] text-slate-300"
            />
          ) : null}
        </div>
      </div>

      {/* Readiness: a thin gold line, decorative (the status text above carries the announcements). */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 flex justify-center pb-[max(2.5rem,calc(env(safe-area-inset-bottom)+1.5rem))]">
        <span data-startup-progress="" className="relative block h-px w-[min(15rem,56vw)] overflow-hidden bg-paper/15">
          <span
            className="absolute inset-0 origin-left bg-gold-500 transition-transform duration-700 ease-[var(--ease-out-expo)]"
            style={{ transform: `scaleX(${progress})` }}
          />
        </span>
      </div>
    </div>
  );
}
