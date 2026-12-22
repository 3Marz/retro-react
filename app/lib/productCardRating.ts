import { settingBoolean, settingNumber } from './settingValue';

export interface ProductCardRatingSettings {
  show: boolean;
  minStars: number;
}

/**
 * Resolve the product-card rating settings. The rating is shown by default;
 * `product_card_rating_min_stars` is clamped to the 1–5 range the theme offers.
 */
export function productCardRatingSettings(
  settings: Record<string, unknown> | undefined
): ProductCardRatingSettings {
  const rawShow = settings?.show_product_card_rating;
  const show = rawShow === undefined || rawShow === null ? true : settingBoolean(rawShow);
  const rawMin = settingNumber(settings?.product_card_rating_min_stars);
  const minStars = rawMin === undefined ? 1 : Math.min(5, Math.max(1, Math.round(rawMin)));
  return { show, minStars };
}

/** Whether a product's average star rating meets the card's display threshold. */
export function shouldShowProductCardRating(
  stars: number,
  settings: Record<string, unknown> | undefined
): boolean {
  if (!Number.isFinite(stars) || stars <= 0) return false;
  const { show, minStars } = productCardRatingSettings(settings);
  return show && stars >= minStars;
}
