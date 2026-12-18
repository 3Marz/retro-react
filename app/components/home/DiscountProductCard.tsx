import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { getActiveCurrency } from '@salla.sa/twilight-theme-engine/api/client';
import { CurrencySymbol, Image, Link } from '@salla.sa/twilight-theme-engine/common';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { SallaAddProductButton } from '@salla.sa/twilight-components-react/add-product-button';
import { SallaButton } from '@salla.sa/twilight-components-react/button';
import { SallaCountDown } from '@salla.sa/twilight-components-react/count-down';
import { openQuickView } from '../../lib/quickView';

export interface DiscountProductCardProps {
  product: Product;
  /** The offer's heading (master's `offer-title`). Hidden on phones; the block renders it above the card there. */
  offerTitle?: string;
}

/** The product's own price row, without the card's red sale colour: the offer
 *  card is master's, where the price stays the footer's text colour. */
function DiscountPrice({ product }: { product: Product }) {
  const { t } = useTranslation();
  const currency = getActiveCurrency(product.currency);

  if (product.is_on_sale) {
    return (
      <div className="discount-product-card__price">
        <b>
          {product.sale_price} <CurrencySymbol currency={currency} />
        </b>
        <span>
          {product.regular_price} <CurrencySymbol currency={currency} />
        </span>
      </div>
    );
  }

  if (product.starting_price) {
    return (
      <div className="discount-product-card__price">
        <span className="discount-product-card__starting">
          {t('pages.products.starting_price', 'Starting from')}
        </span>
        <b>
          {product.starting_price} <CurrencySymbol currency={currency} />
        </b>
      </div>
    );
  }

  return (
    <b className="discount-product-card__price">
      {product.price} <CurrencySymbol currency={currency} />
    </b>
  );
}

/** Master's `getAddButtonLabel`: the button text for the product's state. */
function addButtonLabel(product: Product, t: ReturnType<typeof useTranslation>['t']): string {
  if (product.add_to_cart_label) return product.add_to_cart_label;
  if (product.status === 'sale' && product.type === 'booking') {
    return t('pages.cart.book_now', 'Book now');
  }
  if (product.status === 'sale') return t('pages.cart.add_to_cart', 'Add to Cart');
  if (product.type !== 'donating') return t('pages.products.out_of_stock', 'Out of Stock');
  return t('pages.products.donation_exceed', 'Donation amount exceeded');
}

/** Pad a number to two digits for the countdown's date format. */
const pad = (value: number) => String(value).padStart(2, '0');

/**
 * The countdown wants a date string, but the product detail endpoint returns
 * `discount_ends` as Unix seconds (the list endpoint returns a date string).
 * Convert seconds to the SDK's KSA (UTC+3) `YYYY-MM-DD HH:mm:ss` format; pass
 * date strings through unchanged.
 */
function offerCountdownDate(raw: unknown): string | undefined {
  if (raw === null || raw === undefined || raw === '') return undefined;

  let seconds: number | undefined;
  if (typeof raw === 'number') {
    seconds = raw > 1e11 ? raw / 1000 : raw; // tolerate milliseconds
  } else if (typeof raw === 'string' && /^\d{10,13}$/.test(raw.trim())) {
    const value = Number(raw.trim());
    seconds = raw.trim().length > 10 ? value / 1000 : value;
  }

  if (seconds !== undefined && Number.isFinite(seconds)) {
    const date = new Date((seconds + 3 * 60 * 60) * 1000);
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(
      date.getUTCDate()
    )} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`;
  }

  return typeof raw === 'string' ? raw : undefined;
}

/**
 * `offers-products`' discount card, reimplemented from Twig's
 * `<discount-product-card>` custom element (`discount-product-card.js`).
 *
 * The photo is one rounded block; the details sit in a white panel that attaches
 * to it on desktop (borders removed on the shared edge) and stacks under it on
 * phones. Inside: the product name, its price, the discount countdown, and the
 * add-to-cart + quick-view row. Like the Twig element, it uses the product's own
 * detail payload (the block fetches details, not list cards).
 *
 * Styling: `.discount-product-card` in `04-components/home-blocks.scss`; the
 * frame classes are master's, so the old offer card keeps its shape.
 */
export function DiscountProductCard({ product, offerTitle }: DiscountProductCardProps) {
  const { t } = useTranslation();
  const image = product.image?.url || product.images?.[0]?.url;
  const endsAt = offerCountdownDate(product.discount_ends);

  return (
    <div className="discount-product-card flex flex-col md:flex-row w-full md:h-96">
      <Link
        to={product.url}
        className="discount-product-card__image block w-full mx-auto md:mx-0 md:h-96 md:w-auto md:shrink-0 md:max-w-none rounded-3xl border border-base-200 shadow-md overflow-hidden"
      >
        {image ? (
          <Image
            src={image}
            alt={product.name}
            objectFit="cover"
            className="h-full w-full object-cover"
            noWrapper
          />
        ) : (
          <span className="block h-full w-full bg-base-200" aria-hidden="true" />
        )}
      </Link>

      <div className="discount-product-card__body w-full gap-4 md:gap-6 flex md:flex-col justify-center items-start md:items-center">
        {offerTitle && (
          <h2 className="text-lg text-center underline underline-offset-[10px] md:text-xl font-bold hidden md:block">
            {offerTitle}
          </h2>
        )}

        <div className="discount-product-card__panel p-3 md:p-5 bg-base-50 flex flex-col gap-2 md:gap-3 justify-center items-center border border-base-200 shadow-md md:w-full w-[90%] border-t-0 md:border-t md:ltr:border-l-0 md:rtl:border-r-0 rounded-b-3xl md:ltr:rounded-bl-none md:rtl:rounded-br-none md:ltr:rounded-r-3xl md:rtl:rounded-l-3xl">
          <Link
            to={product.url}
            className="discount-product-card__name text-sm md:text-lg font-normal hover:underline underline-offset-4 text-center leading-snug line-clamp-2"
          >
            {product.name}
          </Link>

          <DiscountPrice product={product} />

          {endsAt && (
            <div className="w-full md:w-4/5 text-center">
              <SallaCountDown
                className="discount-product-card__countdown"
                size="sm"
                date={endsAt}
                boxed={false}
                labeled
              />
            </div>
          )}

          <div className="discount-product-card__actions flex justify-center gap-2 w-full md:w-5/6">
            <SallaAddProductButton
              width="wide"
              className="discount-product-card__add"
              productId={product.id}
              productStatus={product.status}
              productType={product.type}
            >
              {product.status === 'sale' && (
                <i
                  className={`text-sm md:text-base mx-1 md:mx-2 sicon-${
                    product.type === 'booking' ? 'calendar-time' : 'shopping-bag'
                  }`}
                  aria-hidden="true"
                />
              )}
              <span className="text-sm">{addButtonLabel(product, t)}</span>
            </SallaAddProductButton>

            <SallaButton
              shape="icon"
              fill="outline"
              color="primary"
              className="discount-product-card__quick-view"
              ariaLabel={t('pages.products.quick_view', 'Quick view')}
              onClick={() => openQuickView(product.id)}
            >
              <i className="sicon-eye" aria-hidden="true" />
            </SallaButton>
          </div>
        </div>
      </div>
    </div>
  );
}
