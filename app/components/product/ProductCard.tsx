import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { createPortal } from 'react-dom';
import { ProductCard as EngineProductCard } from '@salla.sa/twilight-theme-engine/product';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { SallaButton } from '@salla.sa/twilight-components-react/button';
import { SallaRatingStars } from '@salla.sa/twilight-components-react/rating-stars';
import { openQuickView } from '../../lib/quickView';
import { registerNativeBookingHook } from '../../lib/nativeBooking';
import { withImageFallback } from '../../lib/productImage';
import { shouldShowProductCardRating } from '../../lib/productCardRating';

type ProductCardProps = ComponentProps<typeof EngineProductCard>;

/**
 * Thin wrapper over the engine `ProductCard`.
 *
 * After mount (and whenever the lazily-hydrated bits appear):
 *  - hides every engine wishlist control (image corner + horizontal/full-image
 *    footer) — master's card has add-to-cart + quick view, no wishlist — and
 *    portals a theme quick-view eye button into
 *    `.s-product-card-content-footer` instead.
 *  - sets `loader-position="center"` on the add-to-cart button (grid + list),
 *    and keeps it `fill="outline"` like the Twig card.
 *  - portals the Twig promotion badge onto the card shell (onto the side image
 *    tile for horizontal cards, so it stays centred on that image's top) and the
 *    out-of-stock ribbon onto the card shell (not the image tile), so the ribbon
 *    isn't clipped by the image's rounded corners. The engine only renders an
 *    out-of-stock badge for `withQuantity` cards, which this theme does not use.
 *  - portals a full star row below the title, replacing the engine's compact
 *    star + number next to the price. The theme's `show_product_card_rating`
 *    and `product_card_rating_min_stars` settings control whether it appears.
 * A product with no photo shows the theme's placeholder, as the Twig card does
 * (the engine `Image` renders nothing without a `src`).
 * Inside the Salla app, a booking product's "Book now" fires `mobile::booking.open`
 * instead of opening the booking page (`lib/nativeBooking.ts`).
 * Styling: `04-components/product.scss`.
 */
export function ProductCard(props: ProductCardProps) {
  const { t } = useTranslation();
  const { theme } = useTwilight();
  const ref = useRef<HTMLDivElement>(null);
  const [footerEl, setFooterEl] = useState<HTMLElement | null>(null);
  const [cardEl, setCardEl] = useState<HTMLElement | null>(null);
  const [mainEl, setMainEl] = useState<HTMLElement | null>(null);
  // Vertical/special cards keep the badge on the card shell (top centre = the
  // image top); a horizontal card's image is a side tile, so anchor it there.
  const [promotionEl, setPromotionEl] = useState<HTMLElement | null>(null);
  const { product, isPlaceholder } = useMemo(
    () => withImageFallback(props.product),
    [props.product]
  );
  const ratingStars = Number(product.rating?.stars) || 0;
  const ratingCount = Number(product.rating?.count) || 0;
  const showCardRating = shouldShowProductCardRating(
    ratingStars,
    theme?.settings as Record<string, unknown> | undefined
  );
  // Same precedence as the engine badge; rendered on the card shell instead of
  // inside the image (see `sync`), so it is not clipped by the image tile.
  const preorder = product.preorder as { label?: unknown } | undefined;
  const promotionLabel =
    typeof preorder?.label === 'string' && preorder.label
      ? preorder.label
      : typeof product.promotion_title === 'string'
        ? product.promotion_title
        : '';

  useEffect(() => {
    registerNativeBookingHook();
    const root = ref.current;
    if (!root) return;

    const sync = () => {
      root.querySelectorAll<HTMLElement>('salla-add-product-button').forEach((el) => {
        // Twig's card is an outline, pill-rounded button; keep the engine's fill.
        el.setAttribute('fill', 'outline');
        el.setAttribute('loader-position', 'center');
      });

      const card = root.querySelector<HTMLElement>('.s-product-card');
      if (!card) return;

      // Master's card has add-to-cart + quick view; remove every engine wishlist
      // control (vertical image corner and the horizontal/full-image footer).
      card.querySelectorAll<HTMLElement>('.s-product-card-wishlist-btn').forEach((el) => {
        el.style.display = 'none';
      });

      // The full star row below the title replaces the engine's compact
      // "star icon + number" row next to the price. Hide the engine row even
      // when the theme setting turns the rating off, so no rating leaks through.
      if (ratingStars > 0) {
        const engineRating = card.querySelector<HTMLElement>('.s-product-card-rating');
        if (engineRating) engineRating.style.display = 'none';
      }

      setFooterEl(card.querySelector<HTMLElement>('.s-product-card-content-footer'));
      setCardEl(card);
      setMainEl(card.querySelector<HTMLElement>('.s-product-card-content-main'));
      setPromotionEl(
        card.classList.contains('s-product-card-horizontal')
          ? card.querySelector<HTMLElement>('.s-product-card-image')
          : card
      );
    };

    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [ratingStars, showCardRating, props.layout]);

  return (
    <div
      ref={ref}
      style={{ display: 'contents' }}
      data-theme-product-card=""
      data-image-placeholder={isPlaceholder ? 'true' : undefined}
    >
      <EngineProductCard {...props} product={product} />
      {mainEl &&
        showCardRating &&
        createPortal(
          <div className="product-card-rating">
            <SallaRatingStars
              value={ratingStars}
              reviews={ratingCount}
              size="mini"
              suppressHydrationWarning
            />
          </div>,
          mainEl
        )}
      {promotionEl &&
        promotionLabel &&
        createPortal(<span className="product-card-promotion">{promotionLabel}</span>, promotionEl)}
      {cardEl &&
        props.product.is_out_of_stock &&
        createPortal(
          <span className="product-card-out-ribbon">
            <span>{t('pages.products.out_of_stock', 'Out of stock')}</span>
          </span>,
          cardEl
        )}
      {footerEl &&
        createPortal(
          <QuickViewButton
            productId={props.product.id}
            label={t('pages.products.quick_view', 'Quick view')}
          />,
          footerEl
        )}
    </div>
  );
}

/** Master's card pairs add-to-cart with an eye quick-view button; the modal is
 * mounted by `QuickViewHost` in the layout, so this only announces the id. */
function QuickViewButton({
  productId,
  label,
}: {
  productId: number | string;
  label: string;
}) {
  return (
    <SallaButton
      shape="icon"
      fill="outline"
      color="primary"
      className="product-card-quick-view"
      ariaLabel={label}
      onClick={() => openQuickView(productId)}
    >
      <i className="sicon-eye" aria-hidden="true" />
    </SallaButton>
  );
}
