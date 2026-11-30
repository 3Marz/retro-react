import { memo } from 'react';
import { useQueries } from '@tanstack/react-query';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { product } from '@salla.sa/twilight-theme-engine/api/product';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { ProductsListSkeleton } from '@salla.sa/twilight-components-react';
import { ScrollCarousel } from '../common';
import { firstId } from '../../lib/blockValue';
import { DiscountProductCard } from './DiscountProductCard';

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
 * Ported from Twig's `offers-products.twig` + `<discount-product-card>` custom
 * element: each offer becomes {@link DiscountProductCard} (photo, name, price,
 * discount countdown, add-to-cart + quick view) in the shared
 * {@link ScrollCarousel}, with a peek of the neighbouring offers.
 *
 * Products are fetched by detail id, as the Twig element did
 * (`salla.product.api.fetchOptions`), because the detail payload is what
 * carries `discount_ends` and `add_to_cart_label` for the card.
 *
 * Styling: `.discount-product-card` / `.offers-products__*` in
 * `04-components/home-blocks.scss`.
 */
export const OffersProducts = memo(function OffersProducts({ data }: OffersProductsProps) {
  const { t } = useTranslation();
  const offers = data.offers ?? [];

  const resolved = offers
    .map((offer) => ({ offer, id: firstId(offer.product) }))
    .filter((entry): entry is { offer: Offer; id: number } => entry.id !== null);
  const ids = resolved.map((entry) => entry.id);

  const details = useQueries({
    queries: ids.map((id) => product.queries.detail(String(id))),
  });

  if (!resolved.length) return null;

  const items = resolved
    .map((entry, index) => ({ ...entry, product: details[index]?.data as Product | undefined }))
    .filter(
      (entry): entry is { offer: Offer; id: number; product: Product } => Boolean(entry.product)
    );
  const isPending = details.some((query) => query.isPending);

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
              {offer.title && (
                <h2 className="offers-products__title md:hidden">{offer.title}</h2>
              )}
              <DiscountProductCard product={item} offerTitle={offer.title} />
            </div>
          ))}
        </ScrollCarousel>
      )}
    </div>
  );
});
