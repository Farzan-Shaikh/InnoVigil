import { useEffect, useRef } from 'react';
import { useAppStore } from '../../lib/store.js';

/** Thin gold scroll indicator on the right edge (desktop). Decorative. */
export default function ScrollProgress() {
  const thumb = useRef(null);
  const theme = useAppStore((s) => s.headerTheme);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const vh = window.innerHeight;
      const max = Math.max(1, doc.scrollHeight - vh);
      const ratio = Math.min(1, vh / doc.scrollHeight);
      const h = Math.max(48, ratio * vh * 0.6);
      const y = (window.scrollY / max) * (vh - h);
      if (thumb.current) {
        thumb.current.style.height = `${h}px`;
        thumb.current.style.transform = `translate3d(0, ${y}px, 0)`;
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const ro = new ResizeObserver(schedule);
    ro.observe(document.body);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const light = theme === 'light';
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-y-0 right-0 z-30 hidden w-[3px] md:block">
      <div className={`absolute inset-y-0 right-0 w-px ${light ? 'bg-line-ink' : 'bg-line'}`} />
      <div ref={thumb} className={`absolute right-0 top-0 w-[2px] transition-colors duration-500 ${light ? 'bg-gold-600' : 'bg-gold-500'}`} />
    </div>
  );
}
