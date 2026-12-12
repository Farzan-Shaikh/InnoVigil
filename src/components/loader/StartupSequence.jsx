import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import BinaryReveal from '../motion/BinaryReveal.jsx';
import Emblem from '../brand/Emblem.jsx';
import { startScroll, stopScroll } from '../motion/SmoothScroll.jsx';
import { appStore, waitFor } from '../../lib/store.js';
import { gsap } from '../../lib/motion.js';
import { prefersReducedMotion } from '../../hooks/useReducedMotion.js';
import { useStageAnchor } from '../../three/anchors.js';
import { company } from '../../content/company.js';
import { firstPageReady } from '../motion/PageTransition.jsx';
import { markIntroSeen, shouldPlayIntro } from './introSession.js';

/*
 * Cinematic startup: charcoal field, orbs behind, red binary digits decoding
 * into INNOVIGIL TECHNOLOGIES, the emblem (3D when the WebGL stage is ready in
 * time, otherwise the flat SVG), then the tagline, then a hand-over to the page.
 *
 * Plays once per browser session. Waits for real readiness (fonts, first page,
 * WebGL stage, camera model) with a hard cap, never an artificial delay beyond
 * the ~1.9 s choreography.
 */

// Choreography minimum, and a hard cap on waiting for assets. If WebGL is not
// ready by the cap the page is handed over anyway; the camera fades in later.
const MIN_MS = 1900;
const MAX_MS = 3500;
const EMBLEM_EARLIEST = 480;
const EMBLEM_LATEST = 880;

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
  const root = useRef(null);
  const title = useRef(null);
  const tagline = useRef(null);
  const emblemSlot = useRef(null);
  const svgEmblem = useRef(null);

  useStageAnchor('intro-emblem', emblemSlot, { group: 'emblem', intro: true, fill: 1 });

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
    const steps = [
      document.fonts ? document.fonts.ready : Promise.resolve(),
      firstPageReady(),
      waitFor(stageSettled),
      waitFor((s) => s.cameraModel !== 'idle' || s.stage === 'failed' || s.stage === 'unsupported'),
    ];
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
    };
    if (reduced) {
      later(showEmblemFlat, 0);
    } else {
      later(() => {
        if (appStore.get().stage === 'ready') showEmblem3d();
        else waitFor((s) => s.stage === 'ready', EMBLEM_LATEST).then((ok) => ok && showEmblem3d());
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
      appStore.set({ intro: 'done' });
      // The page is live from this moment: the fading overlay must not swallow clicks.
      if (el) el.style.pointerEvents = 'none';
      gsap.to(el, {
        opacity: 0,
        duration: reduced ? 0.3 : 0.7,
        ease: 'power2.out',
        onComplete: () => !cancelled && setMounted(false),
      });
      if (import.meta.env.DEV) console.info(`[intro] handed over after ${Math.round(performance.now() - started)} ms`);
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
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden text-paper"
    >
      <span className="sr-only">{announce}</span>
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
          className="type-display text-[clamp(2.6rem,9.5vw,8.5rem)] leading-[0.9]"
          lineClassName="[&:nth-child(2)]:mt-[0.12em] [&:nth-child(2)]:text-[0.42em] [&:nth-child(2)]:tracking-[0.34em] [&:nth-child(2)]:text-fog"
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
              className="type-label text-label-lg tracking-[0.32em] text-paper/80"
            />
          ) : null}
        </div>
      </div>

      <div className="shell absolute inset-x-0 bottom-0 flex items-end justify-between pb-[max(1.5rem,env(safe-area-inset-bottom))]" aria-hidden="true">
        <span className="type-label text-steel">Electronic security · Surveillance · Integration</span>
        <span className="type-label tabular-nums text-steel">{String(Math.round(progress * 100)).padStart(3, '0')}%</span>
      </div>
    </div>
  );
}
