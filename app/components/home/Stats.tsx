import { memo, useEffect, useRef, useState } from 'react';

interface Stat {
  icon?: string;
  title?: string;
  number?: number | string;
  more_then?: boolean;
}

export interface StatsData {
  stats?: Stat[];
  position?: number;
  [key: string]: unknown;
}

export interface StatsProps {
  data: StatsData;
}

const COUNT_DURATION_MS = 1200;

/**
 * Counts up once, when the card first scrolls into view. The SSR markup is `0`
 * (as Twig's `<stat-count>` was), so hydration matches; reduced-motion visitors
 * and non-finite values go straight to the number.
 */
function StatCount({ value, more }: { value: number | string; more?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    const target = Number(value);
    if (!el || !Number.isFinite(target) || target <= 0) {
      setDisplay(Number.isFinite(target) && target > 0 ? target : 0);
      return;
    }

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(target);
      return;
    }

    let frame = 0;
    let start = 0;
    const step = (time: number) => {
      if (!start) start = time;
      const progress = Math.min(1, (time - start) / COUNT_DURATION_MS);
      // ease-out cubic, so the number decelerates into place
      setDisplay(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started.current) return;
        started.current = true;
        observer.disconnect();
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.2 }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return (
    <span ref={ref} className="stat-value text-xl md:text-2xl font-bold s-ltr">
      {display}
      {more ? '+' : ''}
    </span>
  );
}

/**
 * `stats` home block — the Twig theme's count-up cards.
 *
 * Replaces the Twig custom element `<stat-count>` with a small React count-up
 * ({@link StatCount}) instead of `customElements.define`.
 */
export const Stats = memo(function Stats({ data }: StatsProps) {
  const { stats = [] } = data;
  if (!stats.length) return null;

  return (
    <div className="container">
      <div className="flex gap-4 sm:gap-8 flex-wrap justify-center">
        {stats.map((stat, index) => (
          <div
            key={`${index}-${stat.title ?? ''}`}
            className="pb-4 pt-5 px-7 border border-base-200 shadow-md rounded-neo w-36 sm:w-52 md:w-60 flex flex-col items-center text-center bg-base-50"
          >
            {stat.icon && <i className={`${stat.icon} mb-1 md:mb-2 text-2xl md:text-3xl`} />}
            <StatCount value={stat.number ?? 0} more={!!stat.more_then} />
            <p className="text-sm md:text-base">{stat.title}</p>
          </div>
        ))}
      </div>
    </div>
  );
});
