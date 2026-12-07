import React, { forwardRef, useEffect, useImperativeHandle } from 'react';
import { vi } from 'vitest';

/**
 * Stand-in for the SDK `salla-slider` used by `ScrollCarousel` in tests.
 * Configure it before rendering; it reports one init event and exposes the
 * imperative methods the carousel's arrows/dots/autoplay call.
 */
export const sliderApi = {
  slideNext: vi.fn(),
  slidePrev: vi.fn(),
  slideTo: vi.fn(),
  sliderInstance: vi.fn(),
};

export const sliderSwiper = {
  activeIndex: 0,
  isBeginning: true,
  isEnd: false,
  perView: 4,
  slides: [] as unknown[],
  slidesPerViewDynamic() {
    return this.perView;
  },
  params: { slidesPerView: 'auto' as const },
};

export function configureSlider({
  total = 8,
  perView = 4,
  active = 0,
  beginning = true,
  end = false,
}: {
  total?: number;
  perView?: number;
  active?: number;
  beginning?: boolean;
  end?: boolean;
} = {}) {
  sliderSwiper.slides = Array.from({ length: total }, () => ({}));
  sliderSwiper.perView = perView;
  sliderSwiper.activeIndex = active;
  sliderSwiper.isBeginning = beginning;
  sliderSwiper.isEnd = end;
  sliderApi.sliderInstance.mockReturnValue(sliderSwiper);
}

export function resetSlider() {
  vi.clearAllMocks();
  configureSlider();
}

export interface MockSallaSliderProps {
  children?: unknown;
  type?: string;
  showControls?: boolean;
  onAfterInit?: (event: { detail: typeof sliderSwiper }) => void;
}

export const MockSallaSlider = forwardRef<unknown, MockSallaSliderProps>(
  function MockSallaSlider(props, ref) {
    useImperativeHandle(ref, () => sliderApi, []);

    useEffect(() => {
      props.onAfterInit?.({ detail: sliderSwiper });
      // One init event per mount, as the SDK's `afterInit` does.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
      <div
        data-testid="salla-slider"
        data-type={props.type}
        data-controls={String(!!props.showControls)}
      >
        {props.children as never}
      </div>
    );
  }
);

/** The core (non-deferred) export, which `ScrollCarousel` uses. */
export const SallaSliderCore = MockSallaSlider;
