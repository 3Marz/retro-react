import { memo } from 'react';
import { useIsClient } from '@salla.sa/twilight-theme-engine/hooks';
import { SallaReviews } from '@salla.sa/twilight-components-react/reviews';
import { ProductsSliderSkeleton } from '@salla.sa/twilight-components-react';
import { blockFlag, scalar } from '../../lib/blockValue';

const SORTS: Record<string, 'top_rating' | 'random' | 'latest'> = {
  highest: 'top_rating',
  random: 'random',
  newest: 'latest',
};

export interface BrutalTestimonialsData {
  order_by?: unknown;
  limit?: number | string;
  hide_names?: unknown;
  display_all_url?: unknown;
  position?: number;
  [key: string]: unknown;
}

export interface BrutalTestimonialsProps {
  data: BrutalTestimonialsData;
}

/**
 * `brutal_testimonials` home block — store reviews in a slider.
 *
 * Replaces Twig's `<brutal-reviews>` custom element with the platform's
 * `SallaReviews` wrapper (the same one the engine's `testimonial` block uses):
 * it fetches store reviews (`type="store"`), sorts them and renders its own
 * testimonial slider, including its localized `blocks.home.testimonials`
 * heading and "view all" link. `order_by`, `limit`, `hide_names` and
 * `display_all_url` map straight onto its props.
 *
 * Rendered only after hydration: the element fills its light DOM itself, which
 * would be children React did not render on the server.
 */
export const BrutalTestimonials = memo(function BrutalTestimonials({
  data,
}: BrutalTestimonialsProps) {
  const isClient = useIsClient();

  const sort = SORTS[scalar(data.order_by)] ?? 'top_rating';
  const limit = Number(data.limit);

  return (
    <div className="container overflow-hidden">
      {isClient ? (
        <SallaReviews
          type="store"
          limit={Number.isFinite(limit) && limit > 0 ? limit : 5}
          sort={sort}
          hideCustomerInfo={blockFlag(data.hide_names, true)}
          displayAllLink={blockFlag(data.display_all_url, true)}
          suppressHydrationWarning
        />
      ) : (
        <ProductsSliderSkeleton />
      )}
    </div>
  );
});
