import { useRef, useState, type MouseEvent } from 'react';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { HookName } from '@salla.sa/twilight-theme-engine/types/hooks';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { getActiveCurrency } from '@salla.sa/twilight-theme-engine/api/client';
import { useWishlist } from '@salla.sa/twilight-theme-engine/hooks/useWishlist';
import { CurrencySymbol, Link, Image } from '@salla.sa/twilight-theme-engine/common';
import { formatSallaPlural } from '@salla.sa/twilight-theme-engine/utils';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { SallaRatingStars } from '@salla.sa/twilight-components-react/rating-stars';
import { SallaSocialShare } from '@salla.sa/twilight-components-react/social-share';
import { SallaInstallment } from '@salla.sa/twilight-components-react/installment';
import { youtubeFacades } from '../../lib/descriptionVideos';
import { ProductMetadata } from './ProductMetadata';
import { WishlistHeartButton } from './WishlistHeartButton';

interface ProductDetailsProps {
  product: Product;
  /** Live SKU of the selected variant; defaults to `product.sku`. */
  sku?: string | null;
  /** Live barcode of the selected variant; defaults to `product.barcode`. */
  barcode?: string | null;
  showTags?: boolean;
}

/**
 * Theme fork of the engine `ProductDetails`, following the Twig product page
 * (`src/views/pages/product/single.twig` on master): title, subtitle, rating,
 * tags, price, share/wishlist, description card, sold/remaining, SKU,
 * installment, metadata and availability in that order.
 *
 * On phones the share/wishlist row is hidden (`product.scss`); the gallery's
 * floating bar carries those actions instead.
 *
 * Upgrade notes: `FORKS.md`.
 */
export function ProductDetails({
  product,
  sku = product.sku,
  barcode = product.barcode,
  showTags = true,
}: ProductDetailsProps) {
  const { t } = useTranslation();

  // Context for all product hooks - contains product data
  const productHookContext = { product };

  return (
    <>
      <HookSlot name={HookName.PRODUCT_DESCRIPTION_START} context={productHookContext} />

      {product.brand?.name && (
        <div className="product-brand mb-4 w-12">
          <Link className="brand-logo" to={product.brand.url || '#'} title={product.brand.name}>
            <Image
              className="max-h-full"
              objectFit="contain"
              src={product.brand.logo}
              title={product.brand.name}
              alt={product.brand.name}
              aspectRatio="1/1"
            />
          </Link>
        </div>
      )}

      <h1 className="text-xl/8 md:text-2xl/10 font-bold mb-3 text-text-color">{product.name}</h1>

      {product.subtitle && (
        <h2 className="product-entry__sub-title text-sm text-text-color opacity-80 leading-6 mb-2">
          {product.subtitle}
        </h2>
      )}

      {product.rating && (
        <div className="product-details__rating mb-2.5">
          <SallaRatingStars value={product.rating.stars} reviews={product.rating.count} />
        </div>
      )}

      {product.is_taxable && (
        <small className="color-grey block mb-2.5">{t('pages.products.tax_included')}</small>
      )}

      {!!product.tags?.length && showTags && (
        <div className="mb-4 space-x-2 rtl:space-x-reverse">
          {product.tags.map((tag) => (
            <Link
              key={tag.name}
              to={tag.url}
              className="py-1 px-2 transition-all border hover:bg-base-200 border-base-200 text-text-color rounded-full text-xs"
            >
              {tag.name}
            </Link>
          ))}
        </div>
      )}

      <ProductPrice product={product} />

      {/* Share + wishlist under the price, as in master's `single.twig`. On
          phones this row is hidden (`product.scss`); the gallery's floating
          bar carries the same actions instead. */}
      <div className="product-details__share-row flex items-center gap-2 mt-3 mb-5">
        <SallaSocialShare className="inline-flex" aria-label="social share" />

        <TitleWishlistButton productId={Number(product.id)} />
      </div>

      <ProductDescription product={product} />

      <ProductQuantityInfo product={product} />

      {sku && (
        <div className="mb-2 flex justify-between py-1 text-sm sm:grid sm:grid-cols-3">
          <div className="flex items-center">
            <i className="sicon-barcode mx-1"></i>
            {t('pages.products.sku')}
          </div>
          <div className="text-unicode">{sku}</div>
        </div>
      )}

      {barcode && (
        <div className="mb-2 flex justify-between py-1 text-sm sm:grid sm:grid-cols-3">
          <div className="flex items-center">
            <i className="sicon-barcode mx-1"></i>
            {t('pages.products.barcode')}
          </div>
          <div className="text-unicode">{barcode}</div>
        </div>
      )}

      <HookSlot name={HookName.PRODUCT_DESCRIPTION} context={productHookContext} />

      <SallaInstallment
        price={String(
          typeof product.base_currency_price === 'object'
            ? product.base_currency_price.amount
            : product.base_currency_price
        )}
      />

      {product.has_metadata && <ProductMetadata />}

      {product.show_availability && (
        <section className="py-2 mb-4 last:mb-0 rounded-md">
          <div className="center-between">
            <label className="flex items-center text-base">
              <span className="sicon-location rtl:ml-1 ltr:mr-1"></span>
              <span className="inline-block">{t('pages.products.availability')}</span>
            </label>
            <div className="mt-1 sm:mt-0 sm:col-span-2 text-end">
              <div className="flex rtl:space-x-reverse space-x-3">
                {/* A button, not `href="#!"`: it opens the branch picker and leaves the URL
                    and history alone. `with-arrow` turns the arrow to the right in LTR (`ltr.scss`). */}
                <button
                  type="button"
                  onClick={() =>
                    window.salla?.event?.dispatch('scopes::open', {
                      mode: 'availability',
                      product_id: String(product.id),
                    })
                  }
                  className="group with-arrow text-primary flex items-center justify-center"
                >
                  <span>{t('pages.products.select_branch')}</span>
                  <span className="sicon-keyboard_arrow_left ms-2 transition-transform rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1"></span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

function TitleWishlistButton({ productId }: { productId: number }) {
  const { t } = useTranslation();
  const wishlist = useWishlist();

  return (
    <WishlistHeartButton
      productId={productId}
      pressed={wishlist.has(productId)}
      className={`btn--wishlist animated ${wishlist.has(productId) ? 'is-added' : 'not-added'}`}
      onClick={() => window.salla?.wishlist.toggle(productId)}
      ariaLabel={t('pages.products.add_to_wishlist', 'Add to wishlist')}
    />
  );
}

function ProductPrice({ product }: { product: Product }) {
  const { t } = useTranslation();
  // The API converts the amounts but still labels them in the store's own currency.
  const priceCurrency = getActiveCurrency(product.currency);

  return (
    <section className="total-price-container flex bg-transparent">
      <div className="w-full">
        <div className="flex whitespace-nowrap price-wrapper gap-4 items-center">
          <div
            className={`${product.is_on_sale ? '' : 'hidden'} price_is_on_sale space-x-2 rtl:space-x-reverse whitespace-nowrap`}
          >
            <h2 className="text-red-800 text-xl inline-block">
              {product.sale_price} <CurrencySymbol currency={priceCurrency} />
            </h2>
            <span className="text-gray-500 line-through">
              {product.regular_price} <CurrencySymbol currency={priceCurrency} />
            </span>
          </div>
          <div
            className={`starting-or-normal-price gap-4 ${product.is_on_sale ? 'hidden' : 'flex'}`}
          >
            {product.starting_price && <span>{t('pages.products.starting_price')}</span>}
            <h2 className="total-price text-text-color opacity-80 text-xl inline-block">
              {product.starting_price ?? product.price} <CurrencySymbol currency={priceCurrency} />
            </h2>
          </div>
        </div>

        <div className="out-of-stock min-h-7 leading-7 hidden text-base text-red-600 !opacity-50 font-bold">
          {t('pages.products.out_of_stock')}
        </div>
      </div>
    </section>
  );
}

/** An `<iframe>` start tag; quoted values may hold `>`. */
const IFRAME_TAG = /<iframe\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;

/** Embedded players (YouTube, Vimeo, maps) load only when scrolled near, unless the merchant set `loading`. */
function lazyIframes(html: string): string {
  return html.replace(IFRAME_TAG, (tag) =>
    /\sloading\s*=/i.test(tag.replace(/"[^"]*"|'[^']*'/g, '""'))
      ? tag
      : tag.replace(/^<iframe/i, '<iframe loading="lazy"')
  );
}

function ProductDescription({ product }: { product: Product }) {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  const articleRef = useRef<HTMLElement>(null);
  // YouTube videos the shopper pressed play on; the rest stay thumbnails.
  const [playingVideos, setPlayingVideos] = useState<ReadonlySet<number>>(() => new Set());

  if (!product.description) return null;

  const description = youtubeFacades(
    lazyIframes(product.description.replace(/&nbsp;/g, '\n')),
    playingVideos,
    t('pages.products.play_video', 'Play video')
  );

  // One listener for every thumbnail in the merchant's HTML.
  const playVideo = (event: MouseEvent<HTMLElement>) => {
    const facade = (event.target as Element).closest?.('[data-video-index]');
    if (!facade) return;
    const index = Number(facade.getAttribute('data-video-index'));
    setPlayingVideos((current) => new Set(current).add(index));
  };

  if (product.has_read_more) {
    return (
      <div className="bg-base-50 border border-base-200 p-4 md:p-5 shadow-sm rounded-2xl mt-5 mb-5 md:mt-0">
        <div className="product__description leading-7">
          <article
            ref={articleRef}
            className="article article--main relative leading-8 overflow-hidden transition-all max-h-0 duration-300 focus:outline-none"
            id="more-content"
            tabIndex={-1}
            style={{ maxHeight: isExpanded ? 'none' : '5.25rem' }}
            onClick={playVideo}
            dangerouslySetInnerHTML={{ __html: description }}
          />
          {/* Fades out once used, so it is also `inert`; focus moves to the text it revealed
              rather than dropping to the top of the page. */}
          <button
            type="button"
            id="btn-show-more"
            aria-expanded={isExpanded}
            aria-controls="more-content"
            inert={isExpanded}
            className={`link--primary inline-block mt-2 cursor-pointer bg-transparent border-0 p-0 ${isExpanded ? 'is-expanded' : ''}`}
            onClick={() => {
              setIsExpanded(true);
              articleRef.current?.focus({ preventScroll: true });
            }}
          >
            {t('pages.products.read_more')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-base-50 border border-base-200 p-4 md:p-5 shadow-sm rounded-2xl mt-5 mb-5 md:mt-0">
      <div className="product__description leading-7">
        <article
          className="article--main"
          onClick={playVideo}
          dangerouslySetInnerHTML={{ __html: description }}
        />
      </div>
    </div>
  );
}

function ProductQuantityInfo({ product }: { product: Product }) {
  const { t } = useTranslation();
  // Like Twig's `{% if product.sold_quantity or product.can_show_remained_quantity %}`:
  // a product that sold 0 has nothing to show either, and the `mb-5` box would be an empty gap.
  if (!((product.sold_quantity ?? 0) > 0) && !product.can_show_remained_quantity) {
    return null;
  }

  return (
    <div className="mb-4 inline-flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md text-sm">
      {(product.sold_quantity ?? 0) > 0 && (
        <div className="!text-red-800">
          <i className="sicon-fire rtl:ml-1.5 ltr:mr-1.5"></i> {t('pages.products.sold')}{' '}
          {/* Salla ships `sold_times` in Laravel plural format; resolve it for the count. */}
          <span>{formatSallaPlural(t('pages.products.sold_times'), product.sold_quantity!)}</span>
        </div>
      )}
      {product.can_show_remained_quantity && (
        <div className="rtl:even:border-r ltr:even:border-l even:border-gray-200 even:ps-4">
          <i className="!text-red-800 sicon-box-bankers rtl:ml-1.5 ltr:mr-1.5"></i>
          {t('pages.products.remained')} <span>{product.quantity}</span>
        </div>
      )}
    </div>
  );
}
