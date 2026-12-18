import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactElement, ReactNode } from 'react';
import { SallaSliderCore as SallaSlider } from '@salla.sa/twilight-components-react/slider';
import { SliderArrowLeftIcon, SliderArrowRightIcon } from '../icons';
import { useMotionAllowed } from '../../hooks/useMotionAllowed';
import { CarouselDots } from './CarouselDots';

export interface ScrollCarouselProps {
  children: ReactNode;
  /** Extra class on the wrapper. */
  className?: string;
  /** The row's title, on the same line as its arrows. Without one the arrows go under the row. */
  heading?: ReactNode;
  prevLabel: string;
  nextLabel: string;
  /** Scroll forward one slide on a timer, back to the start at the end. Off by default. */
  autoPlay?: boolean;
  /** Show the count, arrows and phone dots. Off for blocks whose settings hide them. */
  showControls?: boolean;
  /** Extra Swiper parameters, merged over the shared ones. */
  sliderConfig?: Record<string, unknown>;
}

/** How many slides fit whole; kept for callers/tests that count a visible page. */
export function slidesPerPage(width: number, gap: number, step: number): number {
  return Math.max(1, Math.floor((width + gap + 1) / step));
}

/** The parts of the SDK slider element this component drives. */
interface SliderSwiper {
  activeIndex?: number;
  isBeginning?: boolean;
  isEnd?: boolean;
  slides?: unknown[];
  slidesPerViewDynamic?: () => number;
  params?: { slidesPerView?: number | 'auto' };
}

interface SliderElement extends HTMLElement {
  slideNext?: () => void;
  slidePrev?: () => void;
  slideTo?: (index: number, speed?: number, runCallbacks?: boolean) => void;
}

type SliderEvent = { detail?: SliderSwiper };

interface RailState {
  ready: boolean;
  atStart: boolean;
  atEnd: boolean;
  active: number;
  perPage: number;
  total: number;
}

/** How long each slide stays before `autoPlay` moves on. */
const AUTO_PLAY_INTERVAL_MS = 5000;

/** Swiper config shared by every row: one smooth slide per step, the theme's gaps. */
const SLIDER_CONFIG = {
  watchOverflow: true,
  slidesPerView: 'auto' as const,
  spaceBetween: 12,
  speed: 420,
  breakpoints: {
    768: { spaceBetween: 16 },
    1024: { spaceBetween: 24 },
  },
};

/**
 * Horizontal row of whole slides, driven by the SDK's `SallaSlider` (Swiper)
 * instead of a hand-rolled scroll track. The theme keeps its own heading row,
 * "1–4 of 8" count, arrows and phone dots; they drive the slider through its
 * element API, so every block using this component (products, blog,
 * testimonials, photos-with-text, …) gets the same slider behaviour.
 *
 * Each child becomes a `.swiper-slide`; its own flex-basis (set per block in
 * `04-components/home-blocks.scss`) is the slide width, and the shared
 * `spaceBetween` supplies the gaps.
 *
 * Uses `SallaSliderCore`, not the deferred `SallaSlider`: the deferred wrapper
 * renders a generic slider skeleton until it enters the viewport, which would
 * hide the row's cards from the server HTML. The core element hydrates with the
 * page; the stylesheet lays its slot items out as a row until Swiper takes over.
 */
export function ScrollCarousel({
  children,
  className = '',
  heading,
  prevLabel,
  nextLabel,
  autoPlay = false,
  showControls = true,
  sliderConfig,
}: ScrollCarouselProps) {
  const sliderRef = useRef<SliderElement | null>(null);
  const motionAllowed = useMotionAllowed();
  const slideChildren = useMemo(() => Children.toArray(children), [children]);
  const total = slideChildren.length;
  const config = useMemo(
    () => ({ ...SLIDER_CONFIG, ...sliderConfig }),
    [sliderConfig]
  );

  const [rail, setRail] = useState<RailState>({
    ready: false,
    atStart: true,
    atEnd: false,
    active: 0,
    perPage: 1,
    total,
  });

  const sync = useCallback(
    (swiper?: SliderSwiper) => {
      if (!swiper) return;
      const count = swiper.slides?.length ?? total;
      const perPage = Math.max(
        1,
        Math.round(
          swiper.slidesPerViewDynamic?.() ??
            (typeof swiper.params?.slidesPerView === 'number'
              ? swiper.params.slidesPerView
              : 1)
        )
      );
      setRail({
        ready: true,
        atStart: Boolean(swiper.isBeginning),
        atEnd: Boolean(swiper.isEnd),
        active: swiper.activeIndex ?? 0,
        perPage,
        total: count,
      });
    },
    [total]
  );

  const syncEvent = useCallback((event: SliderEvent) => sync(event.detail), [sync]);

  // Slider children must be Swiper slides; the block's own class stays for its width.
  const slides = useMemo(
    () =>
      slideChildren.map((child) => {
        if (!isValidElement(child)) return child;
        const element = child as ReactElement<{ className?: string }>;
        const className = ['swiper-slide', element.props.className]
          .filter(Boolean)
          .join(' ');
        return cloneElement(element, { className });
      }),
    [slideChildren]
  );

  const fits = rail.ready && rail.total <= rail.perPage;
  const showNav = showControls && total > 1 && !fits;
  const pages = rail.ready ? Math.max(1, Math.ceil(rail.total / rail.perPage)) : 1;
  const activePage = Math.min(pages - 1, Math.floor(rail.active / rail.perPage));

  // Autoplay drives the slider; hover, focus and a hidden tab hold it.
  const hovered = useRef(false);
  const focused = useRef(false);

  useEffect(() => {
    if (!autoPlay || !motionAllowed || !rail.ready) return;
    const timer = window.setInterval(() => {
      if (document.hidden || hovered.current || focused.current) return;
      const slider = sliderRef.current;
      if (!slider) return;
      if (rail.atEnd) slider.slideTo?.(0);
      else slider.slideNext?.();
    }, AUTO_PLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [autoPlay, motionAllowed, rail.ready, rail.atEnd]);

  const nav = showNav && (
    <div className={`scroll-carousel__nav${rail.ready ? '' : ' invisible'}`}>
      {/* Count hidden for now; the arrows alone read cleaner.
      {rail.ready && (
        <span className="scroll-carousel__count">
          {rail.active + 1 === Math.min(rail.total, rail.active + rail.perPage)
            ? rail.active + 1
            : `${rail.active + 1}–${Math.min(rail.total, rail.active + rail.perPage)}`}{' '}
          {t('blocks.home.count_of', 'of')} {rail.total}
        </span>
      )}
      */}
      <button
        type="button"
        aria-label={prevLabel}
        disabled={rail.atStart}
        onClick={() => sliderRef.current?.slidePrev?.()}
      >
        <SliderArrowRightIcon aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={nextLabel}
        disabled={rail.atEnd}
        onClick={() => sliderRef.current?.slideNext?.()}
      >
        <SliderArrowLeftIcon aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <div
      className={`scroll-carousel ${className}`.trim()}
      {...(autoPlay && {
        onMouseEnter: () => {
          hovered.current = true;
        },
        onMouseLeave: () => {
          hovered.current = false;
        },
        onFocus: () => {
          focused.current = true;
        },
        onBlur: () => {
          focused.current = false;
        },
      })}
    >
      {heading && (
        <div className="scroll-carousel__head">
          <div className="scroll-carousel__heading">{heading}</div>
          {nav}
        </div>
      )}

      <SallaSlider
        ref={(element) => {
          sliderRef.current = element as SliderElement | null;
        }}
        type="carousel"
        showControls={false}
        slidesPerView="auto"
        suppressHydrationWarning
        sliderConfig={config}
        onAfterInit={syncEvent}
        onSlideChange={syncEvent}
        onReachBeginning={syncEvent}
        onReachEnd={syncEvent}
      >
        <div slot="items">{slides}</div>
      </SallaSlider>

      {showControls && rail.ready && pages > 1 && (
        <CarouselDots
          pages={pages}
          page={activePage}
          onSelect={(page) => sliderRef.current?.slideTo?.(page * rail.perPage)}
        />
      )}

      {!heading && nav && <div className="scroll-carousel__foot">{nav}</div>}
    </div>
  );
}
