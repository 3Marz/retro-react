import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { createPortal } from 'react-dom';
import { ProductCard as EngineProductCard } from '@salla.sa/twilight-theme-engine/product';
import { useWishlist } from '@salla.sa/twilight-theme-engine/hooks/useWishlist';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { SallaRatingStars } from '@salla.sa/twilight-components-react/rating-stars';
import { registerNativeBookingHook } from '../../lib/nativeBooking';
import { withImageFallback } from '../../lib/productImage';
import { WishlistHeartButton } from './WishlistHeartButton';

type ProductCardProps = ComponentProps<typeof EngineProductCard>;

/**
 * Thin wrapper over the engine `ProductCard`.
 *
 * After mount (and whenever the lazily-hydrated bits appear):
 *  - sets `display: none` inline on a vertical card's own image-corner
 *    wishlist button (a plain style mutation on an existing node — safe,
 *    unlike moving it; see below), and portals a theme-owned wishlist button
 *    into `.s-product-card-content-footer` instead. Hiding it inline rather
 *    than only through `04-components/product.scss` keeps this component
 *    correct on its own — that stylesheet's rule hides it too, from the
 *    first paint.
 *  - The engine's button is a React-owned node; physically moving it there
 *    with `appendChild` (the previous approach) left React still tracking it
 *    as a child of the image container, so on unmount (e.g. navigating away)
 *    React tried to `removeChild` it from a parent it was no longer inside,
 *    throwing `NotFoundError`. A portal keeps this button fully React-managed
 *    at its real DOM location instead.
 *  - sets `loader-position="center"` on the add-to-cart button (grid + list),
 *    and keeps it `fill="outline"` like the Twig card.
 *  - portals the Twig promotion badge and out-of-stock ribbon onto the card
 *    shell (not the image tile), so neither is clipped by the image's rounded
 *    corners. The engine only renders an out-of-stock badge for `withQuantity`
 *    cards, which this theme does not use.
 * A product with no photo shows the theme's placeholder, as the Twig card does
 * (the engine `Image` renders nothing without a `src`).
 * Inside the Salla app, a booking product's "Book now" fires `mobile::booking.open`
 * instead of opening the booking page (`lib/nativeBooking.ts`).
 * Styling: `04-components/product.scss`.
 */
export function ProductCard(props: ProductCardProps) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const [footerEl, setFooterEl] = useState<HTMLElement | null>(null);
  const [cardEl, setCardEl] = useState<HTMLElement | null>(null);
  const [mainEl, setMainEl] = useState<HTMLElement | null>(null);
  const { product, isPlaceholder } = useMemo(
    () => withImageFallback(props.product),
    [props.product]
  );
  const ratingStars = Number(product.rating?.stars) || 0;
  const ratingCount = Number(product.rating?.count) || 0;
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

      // `special` is its own layout in the engine (no `-vertical` class), but
      // the theme treats it as the same padded image-on-top card.
      const vertical = root.querySelector<HTMLElement>(
        '.s-product-card-vertical, .s-product-card-special'
      );
      if (!vertical) return;

      const originalWishlistBtn = vertical.querySelector<HTMLElement>(
        '.s-product-card-image .s-product-card-wishlist-btn'
      );
      if (originalWishlistBtn) originalWishlistBtn.style.display = 'none';

      // The full star row below the title replaces the engine's compact
      // "star icon + number" row next to the price.
      if (ratingStars > 0) {
        const engineRating = vertical.querySelector<HTMLElement>('.s-product-card-rating');
        if (engineRating) engineRating.style.display = 'none';
      }

      setFooterEl(vertical.querySelector<HTMLElement>('.s-product-card-content-footer'));
      setCardEl(vertical);
      setMainEl(vertical.querySelector<HTMLElement>('.s-product-card-content-main'));
    };

    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [ratingStars]);

  return (
    <div
      ref={ref}
      style={{ display: 'contents' }}
      data-theme-product-card=""
      data-image-placeholder={isPlaceholder ? 'true' : undefined}
    >
      <EngineProductCard {...props} product={product} />
      {mainEl &&
        ratingStars > 0 &&
        createPortal(
          <div className="product-card-rating">
            <SallaRatingStars
              value={ratingStars}
              reviews={ratingCount}
              size="small"
              suppressHydrationWarning
            />
          </div>,
          mainEl
        )}
      {cardEl &&
        promotionLabel &&
        createPortal(<span className="product-card-promotion">{promotionLabel}</span>, cardEl)}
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
          // List responses send the id as a numeric string; the wishlist holds numbers.
          <FooterWishlistButton productId={Number(props.product.id)} />,
          footerEl
        )}
    </div>
  );
}

/** Same button the engine renders for `horizontal`/`fullImage` layouts
 * (`ProductCardContent`, theme-engine) — reused here for `vertical`, which
 * the engine only ever places in the image corner. */
function FooterWishlistButton({ productId }: { productId: number }) {
  const { t } = useTranslation();
  const wishlist = useWishlist();
  const inWishlist = wishlist.has(productId);

  return (
    <WishlistHeartButton
      productId={productId}
      ariaLabel={t('pages.wishlist.toggle', 'Add or remove to wishlist')}
      pressed={inWishlist}
      className={`s-product-card-wishlist-btn animated ${inWishlist ? 's-product-card-wishlist-added pulse-anime' : 'not-added un-favorited'}`}
      onClick={() => wishlist.toggle(productId)}
    />
  );
}
