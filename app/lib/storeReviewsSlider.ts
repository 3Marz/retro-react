/**
 * `<salla-reviews>` renders its own `salla-slider` with the SDK's centered
 * "testimonials" preset (1 slide below 1024px, 2 above, active slide centered).
 * The theme's testimonial cards are a row of whole cards (1 / 2 / 3), so the
 * slider is reconfigured globally — every `salla-reviews` on every page, not
 * just BrutalTestimonials — to share the same rhythm as `TestimonialsCarousel`
 * (`04-components/store-reviews.scss` carries the card skin).
 *
 * `SallaSlider` reads `sliderConfig` and merges it last in `getSwiperConfig()`,
 * so this overrides the `testimonials` preset before its first init (and, as a
 * fallback, patches an already-built Swiper instance).
 */
export const STORE_REVIEWS_SLIDER_CONFIG = {
  centeredSlides: false,
  slidesPerView: 1,
  spaceBetween: 12,
  watchOverflow: true,
  breakpoints: {
    640: { slidesPerView: 2, spaceBetween: 16 },
    1024: { slidesPerView: 3, spaceBetween: 24 },
  },
} as const;

interface SwiperParamsLike {
  centeredSlides?: boolean;
  slidesPerView?: number;
  spaceBetween?: number;
  breakpoints?: unknown;
}

interface StoreReviewsSliderElement extends HTMLElement {
  centered?: boolean;
  sliderConfig?: string;
  slider?: { params?: SwiperParamsLike; update?: () => void };
}

const SLIDER_SELECTOR = 'salla-reviews .s-reviews-testimonials-slider';

/** Point one SallaReviews slider at the theme's whole-card row. Idempotent. */
export function configureStoreReviewsSlider(slider: Element): void {
  if (!slider.matches(SLIDER_SELECTOR)) return;
  if ((slider as HTMLElement).dataset.themeStoreReviews === 'on') return;
  (slider as HTMLElement).dataset.themeStoreReviews = 'on';

  const json = JSON.stringify(STORE_REVIEWS_SLIDER_CONFIG);
  // Attributes work even before the lazy `<salla-slider>` upgrades.
  slider.removeAttribute('centered');
  slider.setAttribute('slides-per-view', '1');
  slider.setAttribute('slider-config', json);

  const element = slider as StoreReviewsSliderElement;
  if (
    typeof customElements !== 'undefined' &&
    customElements.get('salla-slider')
  ) {
    element.centered = false;
    element.sliderConfig = json;
  }

  // If the slider already built Swiper before we caught it, patch its params.
  const swiper = element.slider;
  if (swiper?.params) {
    swiper.params.centeredSlides = false;
    swiper.params.slidesPerView = STORE_REVIEWS_SLIDER_CONFIG.slidesPerView;
    swiper.params.spaceBetween = STORE_REVIEWS_SLIDER_CONFIG.spaceBetween;
    swiper.params.breakpoints = STORE_REVIEWS_SLIDER_CONFIG.breakpoints;
    swiper.update?.();
  }
}

/**
 * Watch the document for `<salla-reviews>` sliders (they arrive asynchronously
 * after the reviews request and can mount later inside `RenderWhenVisible`).
 * Returns a cleanup function.
 */
export function setupStoreReviewSliders(doc: Document = document): () => void {
  if (typeof MutationObserver === 'undefined') return () => {};

  const seen = new WeakSet<Element>();

  const configure = (slider: Element) => {
    if (seen.has(slider)) return;
    if (!slider.matches(SLIDER_SELECTOR)) return;
    seen.add(slider);
    configureStoreReviewsSlider(slider);
  };

  const scan = (root: ParentNode) => {
    if (root instanceof Element) configure(root);
    root.querySelectorAll?.(SLIDER_SELECTOR).forEach(configure);
  };

  scan(doc);

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) scan(node as Element);
      });
    }
  });
  observer.observe(doc.documentElement, { childList: true, subtree: true });

  return () => observer.disconnect();
}
