import React from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { ScrollCarousel, slidesPerPage } from '../../../app/components/common/ScrollCarousel';
import {
  configureSlider,
  resetSlider,
  sliderApi,
} from '../../stubs/salla-slider';

vi.mock('@salla.sa/twilight-components-react/slider', async () => ({
  SallaSlider: (await import('../../stubs/salla-slider')).MockSallaSlider,
  SallaSliderCore: (await import('../../stubs/salla-slider')).MockSallaSlider,
}));

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fb?: string) => fb ?? _k }),
}));

beforeEach(() => {
  resetSlider();
});

afterEach(() => {
  cleanup();
});

const slides = (count: number) =>
  Array.from({ length: count }, (_, index) => <div key={index}>{index}</div>);

function carousel(count = 8, heading?: React.ReactNode) {
  return render(
    <ScrollCarousel prevLabel="Previous" nextLabel="Next" heading={heading}>
      {slides(count)}
    </ScrollCarousel>
  );
}

const disabled = (el: HTMLElement | null) => (el as HTMLButtonElement | null)?.disabled;

describe('slidesPerPage', () => {
  it('counts the slides that fit whole, gap included', () => {
    expect(slidesPerPage(1260, 24, 321)).toBe(4);
    expect(slidesPerPage(1260, 24, 428)).toBe(3);
  });

  it('is always at least one', () => {
    expect(slidesPerPage(300, 12, 342)).toBe(1);
  });
});

describe('ScrollCarousel on the SDK SallaSlider', () => {
  it('gives the SDK slider each child as a swiper slide', () => {
    configureSlider({ total: 8, perView: 4 });
    const { container } = carousel(3);

    const slider = container.querySelector('[data-testid="salla-slider"]');
    expect(slider?.getAttribute('data-type')).toBe('carousel');
    expect(container.querySelectorAll('.swiper-slide')).toHaveLength(3);
    expect(container.querySelector('[slot="items"]')?.children).toHaveLength(3);
  });

  it("uses the SDK SallaSlider's keyboard-arrow glyphs", async () => {
    configureSlider({ total: 8, perView: 4, beginning: false, end: false });
    const { getByLabelText } = carousel(8);

    await waitFor(() => expect(disabled(getByLabelText('Previous'))).toBe(false));
    expect(getByLabelText('Previous').querySelector('path')?.getAttribute('d')).toContain(
      'M11.438 22.479'
    );
    expect(getByLabelText('Next').querySelector('path')?.getAttribute('d')).toContain(
      'M20.563 22.104'
    );
  });

  it('steps one slide with the arrows', async () => {
    configureSlider({ total: 8, perView: 4, beginning: false, end: false });
    const { getByLabelText } = carousel(8);
    await waitFor(() => expect(disabled(getByLabelText('Previous'))).toBe(false));

    fireEvent.click(getByLabelText('Next'));
    fireEvent.click(getByLabelText('Previous'));

    expect(sliderApi.slideNext).toHaveBeenCalledTimes(1);
    expect(sliderApi.slidePrev).toHaveBeenCalledTimes(1);
  });

  it('disables each arrow at its end of the row', async () => {
    configureSlider({ total: 8, perView: 4, beginning: true, end: false });
    const start = carousel();
    await waitFor(() => expect(disabled(start.getByLabelText('Previous'))).toBe(true));
    expect(disabled(start.getByLabelText('Next'))).toBe(false);
    start.unmount();

    configureSlider({ total: 8, perView: 4, beginning: false, end: true });
    const end = carousel();
    await waitFor(() => expect(disabled(end.getByLabelText('Next'))).toBe(true));
    expect(disabled(end.getByLabelText('Previous'))).toBe(false);
  });

  it('has no controls when every slide fits', async () => {
    configureSlider({ total: 3, perView: 3 });
    const { queryByLabelText, container } = carousel(3);

    await waitFor(() => expect(queryByLabelText('Next')).toBeNull());
    expect(container.querySelector('.scroll-carousel__nav')).toBeNull();
  });

  it('shows the arrows without a slide count', async () => {
    configureSlider({ total: 8, perView: 4, active: 0 });
    const { container, getByLabelText } = carousel(8);

    await waitFor(() => expect(container.querySelector('.scroll-carousel__nav')).toBeTruthy());
    expect(getByLabelText('Next')).toBeTruthy();
    expect(container.querySelector('.scroll-carousel__count')).toBeNull();
  });

  it('pages the phone dots through the slider', async () => {
    configureSlider({ total: 8, perView: 4, active: 0 });
    const { container } = carousel(8);

    await waitFor(() =>
      expect(container.querySelectorAll('.carousel-dots__dot')).toHaveLength(2)
    );
    fireEvent.click(container.querySelectorAll('.carousel-dots__dot')[1]);

    expect(sliderApi.slideTo).toHaveBeenCalledWith(4);
  });

  it('puts the arrows on the title line when there is a heading', async () => {
    configureSlider({ total: 8, perView: 4 });
    const { container, getByText } = carousel(8, <h2>Title</h2>);
    const head = container.querySelector('.scroll-carousel__head') as HTMLElement;

    await waitFor(() => expect(container.querySelector('.scroll-carousel__nav')).toBeTruthy());
    expect(head.contains(getByText('Title'))).toBe(true);
    expect(container.querySelector('.scroll-carousel__foot')).toBeNull();
  });

  it('puts the arrows under the row without a heading', async () => {
    configureSlider({ total: 8, perView: 4 });
    const { container } = carousel();

    await waitFor(() =>
      expect(container.querySelector('.scroll-carousel__foot .scroll-carousel__nav')).toBeTruthy()
    );
    expect(container.querySelector('.scroll-carousel__head')).toBeNull();
  });

  it('can hide its own arrows and dots', () => {
    configureSlider({ total: 8, perView: 4 });
    const { container, queryByLabelText } = render(
      <ScrollCarousel prevLabel="Previous" nextLabel="Next" showControls={false}>
        {slides(8)}
      </ScrollCarousel>
    );

    expect(queryByLabelText('Next')).toBeNull();
    expect(container.querySelector('.scroll-carousel__nav')).toBeNull();
    expect(container.querySelector('.carousel-dots')).toBeNull();
  });
});
