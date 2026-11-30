/**
 * Horizontal scrolling for the carousels.
 *
 * Native `scrollTo({ behavior: 'smooth' })` is skipped (jumps straight to the
 * target) in some webviews, under the OS's reduced-motion setting, and is cut
 * short by CSS scroll snapping. The theme's rows need one visible, eased step
 * between slides everywhere, so the motion is driven here instead: a short
 * requestAnimationFrame tween of `scrollLeft`, with snapping paused for its
 * duration. Scroll events still fire every frame, so the carousels' counts and
 * active states follow along.
 */

const DURATION_MS = 380;

interface Tween {
  frame: number;
  token: number;
  snapType: string;
  scrollBehavior: string;
}

const tweens = new WeakMap<HTMLElement, Tween>();
let nextToken = 1;

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

const easeOutCubic = (progress: number) => 1 - Math.pow(1 - progress, 3);

/** Stop a running step (a drag starts, the row unmounts, …) and restore snapping. */
export function cancelSmoothScroll(el: HTMLElement): void {
  const tween = tweens.get(el);
  if (!tween) return;
  cancelAnimationFrame(tween.frame);
  tweens.delete(el);
  el.style.scrollSnapType = tween.snapType;
  el.style.scrollBehavior = tween.scrollBehavior;
}

/** Scroll `el` to `target` over {@link DURATION_MS}, easing out. */
export function smoothScrollTo(el: HTMLElement, target: number, duration = DURATION_MS): void {
  const start = el.scrollLeft;
  const distance = target - start;
  if (!Number.isFinite(distance) || Math.abs(distance) < 1) return;

  const running = tweens.get(el);
  // Keep the original inline values across a second click mid-step.
  const snapType = running?.snapType ?? el.style.scrollSnapType;
  const scrollBehavior = running?.scrollBehavior ?? el.style.scrollBehavior;
  if (running) cancelAnimationFrame(running.frame);

  // The browser's smooth scroll would animate each frame's assignment too, and
  // a live snap point can yank the row to the nearest slide mid-tween.
  el.style.scrollSnapType = 'none';
  el.style.scrollBehavior = 'auto';

  if (duration <= 0 || typeof requestAnimationFrame !== 'function') {
    el.scrollLeft = target;
    el.style.scrollSnapType = snapType;
    el.style.scrollBehavior = scrollBehavior;
    return;
  }

  const token = nextToken++;
  const startedAt = now();
  const tween: Tween = { frame: 0, token, snapType, scrollBehavior };
  tweens.set(el, tween);

  const frame = (time: number) => {
    // Another step, a drag or an unmount took over.
    if (tweens.get(el)?.token !== token) return;

    const progress = Math.max(0, Math.min(1, (time - startedAt) / duration));
    el.scrollLeft = start + distance * easeOutCubic(progress);

    if (progress < 1) {
      tween.frame = requestAnimationFrame(frame);
      return;
    }

    tweens.delete(el);
    el.style.scrollSnapType = snapType;
    el.style.scrollBehavior = scrollBehavior;
  };

  tween.frame = requestAnimationFrame(frame);
}

/** Scroll `el` by `delta`, animated like {@link smoothScrollTo}. */
export function smoothScrollBy(el: HTMLElement, delta: number, duration = DURATION_MS): void {
  smoothScrollTo(el, el.scrollLeft + delta, duration);
}
