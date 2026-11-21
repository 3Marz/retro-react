import { memo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { product } from '@salla.sa/twilight-theme-engine/api/product';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { ProductsListSkeleton } from '@salla.sa/twilight-components-react';
import { SallaCountDown } from '@salla.sa/twilight-components-react/count-down';
import { ScrollCarousel } from '../common';
import { ProductCard } from '../product';
import { firstId } from '../../lib/blockValue';

interface Offer {
  title?: string;
  product?: unknown;
}

export interface OffersProductsData {
  offers?: Offer[];
  position?: number;
  [key: string]: unknown;
}

export interface OffersProductsProps {
  data: OffersProductsData;
}

/**
 * `offers-products` home block — one large promo card per offer.
 *
 * Replaces Twig's `<discount-product-card>` custom element with the theme's
 * {@link ProductCard} (horizontal) plus the shared {@link ScrollCarousel}, and
 * the engine's `SallaCountDown` for `discount_ends` instead of a hand-rolled
 * countdown. Products are fetched in one `source=selected` request and put back
 * in the merchant's offer order.
 *
 * Styling: `.offers-products__*` in `04-components/home-blocks.scss`.
 */
export const OffersProducts = memo(function OffersProducts({ data }: OffersProductsProps) {
  const { t } = useTranslation();
  const offers = data.offers ?? [];

  const resolved = offers
    .map((offer) => ({ offer, id: firstId(offer.product) }))
    .filter((entry): entry is { offer: Offer; id: number } => entry.id !== null);
  const ids = resolved.map((entry) => entry.id);

  const { data: result, isPending } = useQuery({
    ...product.queries.list({ source: 'selected', sourceValue: ids, perPage: ids.length }),
    enabled: ids.length > 0,
  });

  if (!resolved.length) return null;

  const byId = new Map<number, Product>(
    (result?.items ?? []).map((item) => [Number(item.id), item])
  );
  const items = resolved
    .map((entry) => ({ ...entry, product: byId.get(entry.id) }))
    .filter((entry): entry is { offer: Offer; id: number; product: Product } =>
      Boolean(entry.product)
    );

  if (!isPending && !items.length) return null;

  return (
    <div className="container overflow-hidden">
      {isPending && !items.length ? (
        <ProductsListSkeleton />
      ) : (
        <ScrollCarousel
          prevLabel={t('blocks.home.reviews_prev', 'Previous')}
          nextLabel={t('blocks.home.reviews_next', 'Next')}
        >
          {items.map(({ offer, product: item }) => (
            <div key={item.id} className="offers-products__slide">
              {offer.title && <h2 className="offers-products__title">{offer.title}</h2>}
              <ProductCard product={item} layout="horizontal" />
              {item.discount_ends && (
                <div className="offers-products__countdown">
                  <SallaCountDown
                    date={item.discount_ends}
                    size="sm"
                    boxed={false}
                    labeled
                  />
                </div>
              )}
            </div>
          ))}
        </ScrollCarousel>
      )}
    </div>
  );
});
