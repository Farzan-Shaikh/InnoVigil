import { Fragment, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react';
import { buildGlyphModel, createDecodePlan, cycleClass, mulberry32, randomBit } from '../../lib/binary.js';
import { motion as motionTokens } from '../../design/tokens.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { observeInView } from '../../hooks/useInView.js';

/*
 * Headline that decodes from flickering binary digits into its real text.
 *
 * Layout never shifts: every character is a plain inline span holding the real
 * glyph, so widths (and kerning, which Chrome shapes across plain inline spans)
 * come from the real letters. Until it settles, a glyph is transparent and a
 * binary digit is drawn over its box. Digits live in one absolutely positioned
 * overlay per word, each centred on its character's measured box: an absolutely
 * positioned child inside every character would split text shaping and lose
 * kerning (measured +4–9 % word width in Archivo). A ResizeObserver on the words
 * keeps the digit boxes in sync with font loading and fluid type.
 *
 * The animation runs in one requestAnimationFrame loop per instance and writes to
 * the DOM through references only; React renders the structure once.
 */

const SEP = '\u0000';
const FLASH_MS = 140;
const JITTER = 0.35;
const B = motionTokens.binary;

const S_VISUAL = { display: 'block' };
const S_LINE = { display: 'block' };
const S_WORD = { position: 'relative', display: 'inline-block', whiteSpace: 'nowrap' };
const S_DIGITS = { position: 'absolute', inset: 0, pointerEvents: 'none', userSelect: 'none' };
// top/bottom 0 give the digit the word's line box, so it shares the glyph baseline.
const S_DIGIT = {
  position: 'absolute',
  top: 0,
  bottom: 0,
  left: 0,
  display: 'flex',
  justifyContent: 'center',
  fontVariantNumeric: 'tabular-nums',
  textTransform: 'none',
  whiteSpace: 'nowrap',
};

const hasAnimate = () => typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';

/** Centres every digit on its glyph's box (reads first, then writes). */
function placeDigits(words) {
  const boxes = words.map(({ el, glyphs }) => {
    const base = el.getBoundingClientRect();
    // Undo ancestor scale transforms (translation cancels out in the subtraction).
    // offsetWidth is rounded to whole pixels, so differences up to 1px are rounding.
    const ow = el.offsetWidth;
    const s = ow > 0 && Math.abs(base.width - ow) > 1 ? base.width / ow : 1;
    return glyphs.map((g) => {
      const r = g.getBoundingClientRect();
      return [(r.left - base.left) / s, r.width / s];
    });
  });
  words.forEach(({ digits }, w) => {
    digits.forEach((d, k) => {
      const [left, width] = boxes[w][k];
      d.style.left = `${left}px`;
      d.style.width = `${width}px`;
    });
  });
}

function createController({ root, visual, chars, opts, onDone }) {
  const n = chars.length;
  const glyph = new Array(n);
  const digit = new Array(n);
  const slots = [];
  const words = [];
  for (const el of visual.querySelectorAll('[data-w]')) {
    const glyphs = Array.from(el.querySelectorAll('[data-i]'));
    const digits = Array.from(el.lastChild.children);
    glyphs.forEach((g, k) => {
      const i = Number(g.dataset.i);
      glyph[i] = g;
      digit[i] = digits[k];
      slots.push(i);
    });
    words.push({ el, glyphs, digits });
  }

  placeDigits(words);
  let resizeObserver = null;
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(() => placeDigits(words));
    for (const w of words) resizeObserver.observe(w.el);
  }

  const bits = new Array(n).fill('');
  let state = 'idle';
  let raf = 0;
  let timer = 0;
  let token = 0;
  let destroyed = false;

  const setState = (next, dir) => {
    state = next;
    root.dataset.binaryState = next;
    if (dir) root.dataset.binaryDir = dir;
  };
  const setBit = (i, b) => {
    if (bits[i] !== b) {
      bits[i] = b;
      digit[i].textContent = b;
    }
  };
  const showGlyph = (i, on) => {
    glyph[i].style.opacity = on ? '' : '0';
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    if (timer) clearTimeout(timer);
    raf = 0;
    timer = 0;
  };

  /** kind: 'hidden' (nothing visible) | 'binary' (static digits) | 'text' (final glyphs) */
  function paint(kind) {
    const rng = mulberry32(7);
    const animated = hasAnimate();
    for (const i of slots) {
      if (animated) for (const a of glyph[i].getAnimations()) a.cancel();
      digit[i].style.opacity = '';
      if (kind === 'text') {
        showGlyph(i, true);
        setBit(i, '');
      } else {
        showGlyph(i, false);
        setBit(i, kind === 'binary' ? randomBit(rng) : '');
      }
    }
  }

  const restingKind = (dir) => {
    if (dir === 'encode' || opts.reduced) return 'text';
    return opts.initial === 'binary' ? 'binary' : 'hidden';
  };

  function complete(dir, my) {
    if (destroyed || my !== token) return;
    stop();
    setState('done', dir);
    onDone(dir);
  }

  function decode(my) {
    const plan = createDecodePlan(chars, { stagger: opts.stagger, scramble: opts.scramble, order: opts.order, jitter: JITTER });
    // Colours for the settle flash, read once (a single style recalculation).
    const flash = hasAnimate();
    const from = new Array(n);
    const to = new Array(n);
    if (flash) {
      for (const i of slots) {
        from[i] = getComputedStyle(digit[i]).color;
        to[i] = getComputedStyle(glyph[i]).color;
      }
    }
    for (const i of slots) showGlyph(i, false);

    const pending = slots.slice();
    let t0 = -1;
    let lastFlip = -Infinity;

    const frame = () => {
      raf = 0;
      if (destroyed || my !== token) return;
      const now = performance.now();
      if (t0 < 0) t0 = now;
      const t = now - t0;
      const flip = now - lastFlip >= opts.tick;
      if (flip) lastFlip = now;

      let w = 0;
      for (let k = 0; k < pending.length; k += 1) {
        const i = pending[k];
        if (t >= plan[i]) {
          setBit(i, '');
          showGlyph(i, true);
          if (flash && from[i] !== to[i]) {
            glyph[i].animate([{ color: from[i] }, { color: to[i] }], { duration: FLASH_MS, easing: 'ease-out' });
          }
        } else {
          if (flip) setBit(i, randomBit());
          pending[w] = i;
          w += 1;
        }
      }
      pending.length = w;

      if (w === 0) complete('decode', my);
      else raf = requestAnimationFrame(frame);
    };
    // First frame synchronously so digits are on screen in the very next paint.
    frame();
  }

  function encode(my) {
    const plan = createDecodePlan(chars, { stagger: opts.stagger, scramble: opts.scramble, order: opts.order, jitter: JITTER });
    const sc = Math.max(1, opts.scramble);
    // Char i becomes a digit at `at`, flickers, fades from `fadeAt` and is gone at `end`.
    const at = new Array(n);
    const fadeAt = new Array(n);
    const end = new Array(n);
    const live = new Uint8Array(n);
    for (const i of slots) {
      at[i] = Math.max(0, plan[i] - opts.scramble);
      end[i] = at[i] + sc;
      fadeAt[i] = at[i] + sc * 0.55;
    }

    const pending = slots.slice();
    let t0 = -1;
    let lastFlip = -Infinity;

    const frame = () => {
      raf = 0;
      if (destroyed || my !== token) return;
      const now = performance.now();
      if (t0 < 0) t0 = now;
      const t = now - t0;
      const flip = now - lastFlip >= opts.tick;
      if (flip) lastFlip = now;

      let w = 0;
      for (let k = 0; k < pending.length; k += 1) {
        const i = pending[k];
        if (t >= at[i]) {
          if (!live[i]) {
            live[i] = 1;
            showGlyph(i, false);
            setBit(i, randomBit());
          } else if (flip) {
            setBit(i, randomBit());
          }
          if (t >= end[i]) {
            setBit(i, '');
            digit[i].style.opacity = '';
            continue;
          }
          if (t >= fadeAt[i]) digit[i].style.opacity = String(1 - (t - fadeAt[i]) / (end[i] - fadeAt[i]));
        }
        pending[w] = i;
        w += 1;
      }
      pending.length = w;

      if (w === 0) complete('encode', my);
      else raf = requestAnimationFrame(frame);
    };
    frame();
  }

  function start(dir, delaySeconds) {
    stop();
    token += 1;
    const my = token;
    setState('running', dir);

    if (opts.reduced || slots.length === 0) {
      paint(dir === 'encode' ? 'hidden' : 'text');
      queueMicrotask(() => complete(dir, my));
      return;
    }

    const begin = () => {
      timer = 0;
      if (destroyed || my !== token) return;
      if (dir === 'encode') encode(my);
      else decode(my);
    };
    if (delaySeconds > 0) timer = setTimeout(begin, delaySeconds * 1000);
    else begin();
  }

  return {
    /** Starts `dir` only if nothing has run yet (used by triggers). */
    run(dir, delaySeconds = 0) {
      if (state === 'idle' && !destroyed) start(dir, delaySeconds);
    },
    /** Resets to the resting state and plays `dir` again. */
    restart(dir, delaySeconds = 0) {
      if (destroyed) return;
      stop();
      paint(restingKind(dir));
      start(dir, delaySeconds);
    },
    /** Turns whatever is visible back into digits and fades them out. */
    encode(delaySeconds = 0) {
      if (destroyed) return;
      stop();
      paint('text');
      start('encode', delaySeconds);
    },
    reset() {
      if (destroyed) return;
      stop();
      token += 1;
      paint(restingKind(opts.mode));
      setState('idle', opts.mode);
    },
    destroy() {
      destroyed = true;
      stop();
      token += 1;
      resizeObserver?.disconnect();
    },
  };
}

/**
 * @param {object} props
 * @param {string} [props.as='div']
 * @param {string[]} [props.lines] Lines of text; `*word*` marks an accent.
 * @param {string} [props.text] Single line alternative to `lines`.
 * @param {string} [props.accentClassName='text-accent'] Class for `*accent*` glyphs (themed: gold on dark, navy on light).
 * @param {string|string[]} [props.digitClassName='text-gold-500'] Class for the binary digits; an array is
 *   cycled per character, e.g. ['text-gold-500', 'text-blue-300'] for mixed gold and blue digits.
 * @param {'inview'|'mount'|'manual'} [props.trigger='inview']
 * @param {'hidden'|'binary'} [props.initial='hidden']
 * @param {'decode'|'encode'} [props.mode='decode']
 * @param {(dir: 'decode'|'encode') => void} [props.onComplete]
 * @param {{ current: { play: Function, encode: Function, reset: Function } | null }} [props.ref]
 */
export default function BinaryReveal({
  as: Tag = 'div',
  lines,
  text,
  className,
  lineClassName,
  accentClassName = 'text-accent',
  digitClassName = 'text-gold-500',
  trigger = 'inview',
  play,
  delay = 0,
  stagger = B.stagger,
  scramble = B.scramble,
  tick = B.tick,
  order = 'ltr',
  initial = 'hidden',
  mode = 'decode',
  threshold = 0.35,
  onComplete,
  replayKey,
  ref,
  ...rest
}) {
  const reduced = useReducedMotion();

  let sourceKey = '';
  if (Array.isArray(lines)) sourceKey = lines.map((l) => (l === undefined || l === null ? '' : String(l))).join(SEP);
  else if (lines !== undefined && lines !== null) sourceKey = String(lines);
  else if (text !== undefined && text !== null) sourceKey = String(text);

  const model = useMemo(() => buildGlyphModel(sourceKey ? sourceKey.split(SEP) : []), [sourceKey]);

  const rootRef = useRef(null);
  const visualRef = useRef(null);
  const ctrlRef = useRef(null);
  const completeRef = useRef(onComplete);

  useLayoutEffect(() => {
    completeRef.current = onComplete;
  });

  // Build the controller, apply the resting state before the first paint and arm the trigger.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const visual = visualRef.current;
    if (!root || !visual) return undefined;

    const ctrl = createController({
      root,
      visual,
      chars: model.chars,
      opts: { stagger, scramble, tick, order, initial, mode, reduced },
      onDone: (dir) => completeRef.current?.(dir),
    });
    ctrlRef.current = ctrl;
    ctrl.reset();

    let disconnect = null;
    if (trigger === 'mount' || (trigger === 'inview' && reduced)) {
      ctrl.run(mode, reduced ? 0 : delay);
    } else if (trigger === 'inview') {
      // Runs immediately when IntersectionObserver is unavailable.
      disconnect = observeInView(root, { threshold, once: true }, () => ctrl.run(mode, delay));
    }

    return () => {
      disconnect?.();
      ctrl.destroy();
      if (ctrlRef.current === ctrl) ctrlRef.current = null;
    };
  }, [model, stagger, scramble, tick, order, initial, mode, reduced, trigger, delay, threshold, replayKey]);

  // Manual trigger: start when `play` becomes true (re-armed whenever the controller is rebuilt).
  useEffect(() => {
    if (trigger === 'manual' && play) ctrlRef.current?.run(mode, reduced ? 0 : delay);
  }, [trigger, play, mode, delay, reduced, model, stagger, scramble, tick, order, initial, threshold, replayKey]);

  useImperativeHandle(
    ref,
    () => ({
      /** Replays the configured mode from its resting state. */
      play: ({ delay: d = 0 } = {}) => ctrlRef.current?.restart(mode, d),
      /** Encodes the visible text back into digits and fades them out. */
      encode: ({ delay: d = 0 } = {}) => ctrlRef.current?.encode(d),
      /** Returns to the resting state without playing. */
      reset: () => ctrlRef.current?.reset(),
    }),
    [mode],
  );

  return (
    <Tag ref={rootRef} className={className} data-binary-reveal="" {...rest}>
      <span className="sr-only">{model.text}</span>
      <span ref={visualRef} aria-hidden="true" style={S_VISUAL}>
        {model.lines.map((line, li) => (
          <span key={li} className={lineClassName} style={S_LINE}>
            {line.words.map((word, wi) => (
              <Fragment key={wi}>
                {wi > 0 ? ' ' : null}
                <span data-w="" style={S_WORD}>
                  {word.chars.map((c) => (
                    <span key={c.i} data-i={c.i} className={c.accent ? accentClassName : undefined}>
                      {c.ch}
                    </span>
                  ))}
                  <span style={S_DIGITS}>
                    {word.chars.map((c) => (
                      <span key={c.i} className={cycleClass(digitClassName, c.i)} style={S_DIGIT} />
                    ))}
                  </span>
                </span>
              </Fragment>
            ))}
          </span>
        ))}
      </span>
    </Tag>
  );
}
