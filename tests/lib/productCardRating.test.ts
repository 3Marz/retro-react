import { describe, it, expect } from 'vitest';
import {
  productCardRatingSettings,
  shouldShowProductCardRating,
} from '../../app/lib/productCardRating';

describe('productCardRatingSettings', () => {
  it('defaults to showing ratings with a minimum of one star', () => {
    expect(productCardRatingSettings(undefined)).toEqual({ show: true, minStars: 1 });
    expect(productCardRatingSettings({})).toEqual({ show: true, minStars: 1 });
  });

  it('reads boolean switches in every shape the dashboard sends', () => {
    expect(productCardRatingSettings({ show_product_card_rating: false }).show).toBe(false);
    expect(productCardRatingSettings({ show_product_card_rating: [{ value: false }] }).show).toBe(
      false
    );
    expect(productCardRatingSettings({ show_product_card_rating: 'true' }).show).toBe(true);
  });

  it('reads and clamps the minimum stars threshold', () => {
    expect(
      productCardRatingSettings({ product_card_rating_min_stars: 4 }).minStars
    ).toBe(4);
    expect(
      productCardRatingSettings({ product_card_rating_min_stars: '3' }).minStars
    ).toBe(3);
    expect(
      productCardRatingSettings({ product_card_rating_min_stars: [{ value: '5' }] }).minStars
    ).toBe(5);
    expect(
      productCardRatingSettings({ product_card_rating_min_stars: 0 }).minStars
    ).toBe(1);
    expect(
      productCardRatingSettings({ product_card_rating_min_stars: 9 }).minStars
    ).toBe(5);
    expect(
      productCardRatingSettings({ product_card_rating_min_stars: 'invalid' }).minStars
    ).toBe(1);
  });
});

describe('shouldShowProductCardRating', () => {
  it('requires a positive rating at or above the threshold', () => {
    expect(shouldShowProductCardRating(0, {})).toBe(false);
    expect(shouldShowProductCardRating(3, { product_card_rating_min_stars: 4 })).toBe(false);
    expect(shouldShowProductCardRating(4, { product_card_rating_min_stars: 4 })).toBe(true);
    expect(shouldShowProductCardRating(4.5, { product_card_rating_min_stars: 4 })).toBe(true);
  });

  it('is always false when ratings are disabled', () => {
    expect(
      shouldShowProductCardRating(5, {
        show_product_card_rating: false,
        product_card_rating_min_stars: 1,
      })
    ).toBe(false);
  });
});
