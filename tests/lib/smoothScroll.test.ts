import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cancelSmoothScroll,
  smoothScrollBy,
  smoothScrollTo,
} from '../../app/lib/smoothScroll';

let frame: FrameRequestCallback | undefined;

function track() {
  const el = document.createElement('div');
  let position = 0;
  Object.defineProperty(el, 'scrollLeft', {
    configurable: true,
    get: () => position,
    set: (value: number) => {
      position = value;
    },
  });
  el.style.scrollSnapType = 'x proximity';
  document.body.appendChild(el);
  return el;
}

beforeEach(() => {
  frame = undefined;
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((callback: FrameRequestCallback) => {
      frame = callback;
      return 1;
    })
  );
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.spyOn(performance, 'now').mockReturnValue(1000);
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('smoothScroll', () => {
  it('tweens to the target over the duration, easing out', () => {
    const el = track();

    smoothScrollTo(el, 100, 100);
    expect(el.style.scrollSnapType).toBe('none');

    frame?.(1050);
    expect(el.scrollLeft).toBeCloseTo(87.5);

    frame?.(1100);
    expect(el.scrollLeft).toBe(100);
    expect(el.style.scrollSnapType).toBe('x proximity');
  });

  it('steps by a delta from wherever the row is', () => {
    const el = track();
    el.scrollLeft = 40;

    smoothScrollBy(el, 60, 100);
    frame?.(1100);

    expect(el.scrollLeft).toBe(100);
  });

  it('restores snapping when a drag cancels the step', () => {
    const el = track();

    smoothScrollTo(el, 100, 100);
    cancelSmoothScroll(el);

    expect(el.style.scrollSnapType).toBe('x proximity');
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });

  it('ignores a target it is already at', () => {
    const el = track();

    smoothScrollTo(el, 0, 100);

    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });
});
