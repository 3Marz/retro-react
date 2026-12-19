import { describe, it, expect, afterEach, vi } from 'vitest';
import {
  STORE_REVIEWS_SLIDER_CONFIG,
  configureStoreReviewsSlider,
  setupStoreReviewSliders,
} from '../../app/lib/storeReviewsSlider';

function addReviews(attrs = 'centered slides-per-view="3"') {
  document.body.innerHTML = `
    <salla-reviews>
      <div class="s-reviews-container">
        <salla-slider id="reviews-slider" class="s-reviews-testimonials-slider" ${attrs}>
          <div class="s-slider-wrapper"></div>
        </salla-slider>
      </div>
    </salla-reviews>`;
  return document.getElementById('reviews-slider') as HTMLElement;
}

afterEach(() => {
  document.body.innerHTML = '';
  delete (window as { salla?: unknown }).salla;
});

describe('SallaReviews slider configuration', () => {
  it('asks Swiper for 1 / 2 / 3 whole cards with the testimonial gaps', () => {
    expect(STORE_REVIEWS_SLIDER_CONFIG.centeredSlides).toBe(false);
    expect(STORE_REVIEWS_SLIDER_CONFIG.slidesPerView).toBe(1);
    expect(STORE_REVIEWS_SLIDER_CONFIG.spaceBetween).toBe(12);
    expect(STORE_REVIEWS_SLIDER_CONFIG.breakpoints).toEqual({
      640: { slidesPerView: 2, spaceBetween: 16 },
      1024: { slidesPerView: 3, spaceBetween: 24 },
    });
  });

  it('overrides the SDK centered preset through the slider config attribute', () => {
    const slider = addReviews();

    configureStoreReviewsSlider(slider);

    expect(slider.hasAttribute('centered')).toBe(false);
    expect(slider.getAttribute('slides-per-view')).toBe('1');
    expect(JSON.parse(slider.getAttribute('slider-config') || '{}')).toEqual(
      STORE_REVIEWS_SLIDER_CONFIG
    );
    expect(slider.dataset.themeStoreReviews).toBe('on');
  });

  it('leaves a slider outside salla-reviews alone', () => {
    document.body.innerHTML = `<salla-slider id="other" class="s-reviews-testimonials-slider" centered></salla-slider>`;
    const other = document.getElementById('other')!;

    configureStoreReviewsSlider(other);

    expect(other.hasAttribute('centered')).toBe(true);
    expect(other.hasAttribute('slider-config')).toBe(false);
  });

  it('patches an already-initialized Swiper as a fallback', () => {
    const slider = addReviews();
    const update = vi.fn();
    (slider as unknown as { slider: unknown }).slider = { params: {}, update };

    configureStoreReviewsSlider(slider);

    const swiper = (slider as unknown as { slider: { params: Record<string, unknown> } }).slider;
    expect(swiper.params.centeredSlides).toBe(false);
    expect(swiper.params.slidesPerView).toBe(1);
    expect(swiper.params.spaceBetween).toBe(12);
    expect(swiper.params.breakpoints).toEqual(STORE_REVIEWS_SLIDER_CONFIG.breakpoints);
    expect(update).toHaveBeenCalledOnce();
  });

  it('catches sliders that mount asynchronously and cleans up its observer', async () => {
    document.body.innerHTML = '';
    const stop = setupStoreReviewSliders(document);

    const slider = addReviews();
    // MutationObserver delivers asynchronously.
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(slider.getAttribute('slides-per-view')).toBe('1');
    expect(JSON.parse(slider.getAttribute('slider-config') || '{}')).toEqual(
      STORE_REVIEWS_SLIDER_CONFIG
    );

    stop();
    const later = addReviews('centered');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(later.hasAttribute('centered')).toBe(true);
    expect(later.hasAttribute('slider-config')).toBe(false);
  });
});
