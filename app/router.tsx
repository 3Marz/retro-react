import { lazy } from 'react';
import { createRouter } from '@salla.sa/twilight-theme-engine/tanstack';
import { registry } from '@salla.sa/twilight-theme-engine';
import {
  registerHomeComponents,
  registerHomeComponentConfig,
  DefaultHomeComponents,
} from '@salla.sa/twilight-theme-engine/routes/home';
import {
  ProductsListSkeleton,
  ProductsSliderSkeleton,
  SliderSkeleton,
} from '@salla.sa/twilight-components-react';
import { routeTree } from './routeTree.gen';
import {
  Banners,
  Brands,
  BrutalTestimonials,
  Categories,
  CustomReviews,
  CustomTestimonials,
  EnhancedSlider,
  FeaturedProducts,
  featuredProductsConfig,
  FixedProducts,
  LatestProducts,
  MainLinks,
  Marquee,
  OffersProducts,
  PhotoAndText,
  PhotosSlider,
  ProductSliderRetro,
  ProductsSlider,
  Questions,
  Separator,
  SliderProductsWithHeader,
  SquareBanner,
  Stats,
  StoreFeatures,
  TextAndButton,
  EnhancedSquareBanners,
} from './components/home';
import { Blog } from './components/home/Blog';
import {
  FeaturedProductsSpecialOffer,
  FeaturedProductsWithSpecialProduct,
} from './components/home/FeaturedProducts';
import { PhotosSliderWithText } from './components/home/PhotosSliderWithText';
import { registerThemeHooks } from './hooks';
import { ProductListSkeleton } from './components/product/ProductListSkeleton';
import { blockFlag } from './lib/blockValue';

const ProductListPage = lazy(() =>
  import('./components/product/ProductListPage').then((m) => ({ default: m.ProductListPage }))
);

// Register theme-level hooks (AddProductToast, DigitalFilesSettings, etc.)
registerThemeHooks();

registry.register('product:list-page', ProductListPage);
registry.register('product:list-skeleton', ProductListSkeleton);

registerHomeComponents({
  ...DefaultHomeComponents,
  brands: Brands,
  'enhanced-slider': EnhancedSlider,
  'custom-testimonials': CustomTestimonials,
  'main-links': MainLinks,
  'square-links': MainLinks,
  // Replaces the engine Swiper with the theme's scroll carousel (home block +
  // the product page's "similar products" `best-offers-<n>-slider`).
  'products-slider': ProductsSlider,
  // Replaces the engine Swiper with the theme's scroll carousel — same
  // progress bar + arrows as testimonials/products, cards instead of a thin
  // full-width banner strip.
  'photos-slider': PhotosSlider,
  'photos-slider-with-text': PhotosSliderWithText,
  // The renderer checks `home:featured-products:<view_style>` before the bare
  // key (theme-engine `HomePageRenderer.getComponentByPath`), and
  // `...DefaultHomeComponents` above still has the engine's own component
  // registered under the three literal `styleN` variants — leaving those out
  // here would mean only view_style-less / unrecognised blocks ever reach
  // this component, and every `style1`/`style2`/`style3` block keeps
  // rendering the broken engine variants this fork exists to replace.
  'featured-products': FeaturedProducts,
  'featured-products:style1': FeaturedProducts,
  'featured-products:style2': FeaturedProducts,
  'featured-products:style3': FeaturedProducts,
  // The block's other two layouts, each its own block.
  'featured-products-special-offer': FeaturedProductsSpecialOffer,
  'featured-products-special-product': FeaturedProductsWithSpecialProduct,
  // Fork of the engine block so its grid renders the theme's ProductCard wrapper.
  'fixed-products': FixedProducts,
  // Fork of the engine's no-blocks fallback, for the same reason.
  'latest-products': LatestProducts,
  'slider-products-with-header': SliderProductsWithHeader,
  'enhanced-square-banners': EnhancedSquareBanners,
  blog: Blog,
  // Ported Twig blocks (batch A): static / markup-only.
  marquee: Marquee,
  categories: Categories,
  separator: Separator,
  stats: Stats,
  text_and_button: TextAndButton,
  'store-feat-retro': StoreFeatures,
  banners_brutal: Banners,
  // Ported Twig blocks (batch B): collections and the product band.
  'square-banner-brutal': SquareBanner,
  questions: Questions,
  'photo-and-text': PhotoAndText,
  'product-slider-retro': ProductSliderRetro,
  // Ported Twig blocks (batch C): custom-element replacements.
  'offers-products': OffersProducts,
  brutal_testimonials: BrutalTestimonials,
  custom_reviews: CustomReviews,
});

// Wrapper `<section>` classes for `featured-products` — the engine only styles
// the literal `styleN` values; this covers the semantic `view_style`s too.
// `custom-testimonials` gets `s-block--full-bg` so the gray band runs edge-to-edge.
registerHomeComponentConfig({
  'featured-products': featuredProductsConfig,
  'featured-products-special-offer': featuredProductsConfig,
  'featured-products-special-product': featuredProductsConfig,
  // Gray band edge to edge; the height is a card plus the heading and controls.
  blog: {
    className: 's-block s-block--blog s-block--full-bg',
    height: 'clamp(480px, 45vw, 660px)',
  },
  // The two testimonial blocks share one card/carousel and the same band,
  // height and mount behaviour (they differ only in their manifest fields).
  'custom-testimonials': {
    height: 'clamp(520px, 44vw, 640px)',
    renderOnMount: true,
  },
  // Lazy placements (blocks 4+): reserve the loaded blocks' height and show the
  // same SliderSkeleton the SSR path shows (sized in home-blocks.scss), not the
  // engine's 400px/200px defaults with mismatched skeletons (CLS on scroll-in).
  'enhanced-slider': {
    height: 'max(528px, calc(100vw / 2.4))', // the 12:5 slide ratio, with master's phone minimum
    placeholder: <SliderSkeleton />,
    // The boxed variant (`in_container`) is capped at the container width, so
    // its skeleton must be too (home-blocks.scss) or the reservation oversizes.
    className: (data) =>
      `s-block s-block--enhanced-slider${data.in_container ? ' s-block--enhanced-slider-boxed' : ''}`,
  },
  'main-links': {
    // A square card per link (16% of the container on desktop), as in master.
    height: '200px',
    placeholder: <SliderSkeleton />,
    // Keeps the engine entry's merge classes; theme config replaces, not merges.
    className: (data) => {
      const mergeWithTop = data.merge_links_with_top_component;
      return [
        's-block',
        's-block--main-links',
        mergeWithTop && data.position ? 'merge-with-top-component' : '',
        !data.title && mergeWithTop ? 'merged-has-no-title' : '',
      ]
        .filter(Boolean)
        .join(' ');
    },
  },
  'square-links': {
    height: '144px', // .slide--cat-entry h-36 cards (square-links keeps the card look)
    placeholder: <SliderSkeleton />,
  },
  // The centred banner (--stage-w in home-blocks.scss, at the usual 1.7 shape)
  // plus its pager, so the real content doesn't shift the page on load.
  'photos-slider': {
    height: 'calc(min(1260px, 100vw - 3rem, max(18rem, (100vh - 14rem) * 1.7)) / 1.7 + 3.25rem)',
    placeholder: <SliderSkeleton />,
    className: (data) =>
      `s-block s-block--photos-slider${data.is_repeated ? ' repeated-block' : ''}`,
  },
  'photos-slider-with-text': {
    height: 'clamp(300px, 36vw, 470px)', // a card plus the controls row
    placeholder: <SliderSkeleton />,
    className: (data) =>
      `s-block s-block--photos-slider-with-text${data.in_container ? ' s-block--photos-slider-with-text-boxed' : ''}`,
  },

  // Ported Twig blocks (batch A). `s-block` supplies the top margin; blocks
  // whose `top_margin` is off drop it, as in their Twig templates. They are
  // static markup, so they mount with the page rather than lazily.
  marquee: {
    height: '48px',
    renderOnMount: true,
    className: (data) =>
      blockFlag(data.top_margin, true) ? 's-block s-block--marquee' : 's-block--marquee',
  },
  categories: {
    height: '320px',
    renderOnMount: true,
  },
  separator: {
    height: '24px',
    renderOnMount: true,
  },
  stats: {
    height: '200px',
    renderOnMount: true,
  },
  text_and_button: {
    height: '260px',
    renderOnMount: true,
  },
  'store-feat-retro': {
    height: '280px',
    renderOnMount: true,
    className: (data) =>
      [
        blockFlag(data.top_margin, true) ? 's-block' : '',
        's-block--store-feat-retro',
        blockFlag(data.dark_bg, true) ? 's-block--store-feat-retro-dark' : '',
      ]
        .filter(Boolean)
        .join(' '),
  },
  banners_brutal: {
    // A 2.4:1 banner at container width, plus the pager row.
    height: 'calc(min(1260px, 100vw - 3rem) / 2.4 + 3rem)',
    placeholder: <SliderSkeleton />,
    className: (data) =>
      `${blockFlag(data.top_margin, true) ? 's-block ' : ''}s-block--banners_brutal`.trim(),
  },

  // Batch B: collections and the coloured product band.
  'square-banner-brutal': {
    // Twig's fixed mosaic: 50rem on phones, 45rem from `md`.
    height: '50rem',
  },
  questions: {
    height: '360px',
    renderOnMount: true,
  },
  'photo-and-text': {
    height: 'clamp(320px, 40vw, 560px)',
  },
  'product-slider-retro': {
    height: 'clamp(420px, 42vw, 520px)', // a card plus the heading row
    placeholder: <ProductsListSkeleton />,
    className: (data) =>
      `${blockFlag(data.top_margin, true) ? 's-block ' : ''}s-block--product-slider-retro`.trim(),
  },

  // Batch C: custom-element replacements.
  'offers-products': {
    // One wide promo card, its title and (when the product has one) the countdown.
    height: 'clamp(420px, 42vw, 520px)',
    placeholder: <ProductsListSkeleton count={1} />,
  },
  brutal_testimonials: {
    height: 'clamp(480px, 45vw, 640px)',
    placeholder: <ProductsSliderSkeleton />,
  },
  custom_reviews: {
    height: 'clamp(520px, 44vw, 640px)',
    renderOnMount: true,
  },
});

// Singleton for client-side (preserves QueryClient cache across navigations)
// SSR creates fresh instances per request via getRouter()
let clientRouter: ReturnType<typeof createRouter> | null = null;

// TanStack Start expects getRouter() for SSR compatibility
export function getRouter() {
  // On client: reuse existing router to preserve QueryClient cache
  if (typeof window !== 'undefined' && clientRouter) {
    return clientRouter;
  }

  // On SSR or first client load: create new router
  const router = createRouter(routeTree);

  // Cache for client-side
  if (typeof window !== 'undefined') {
    clientRouter = router;
  }

  return router;
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
