import { memo } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { TestimonialsCarousel, type TestimonialItem } from '../common';

interface Review {
  profile_img?: string;
  name?: string;
  text?: string;
  stars?: number | string;
}

export interface CustomReviewsData {
  title?: string;
  reviews?: Review[];
  position?: number;
  [key: string]: unknown;
}

export interface CustomReviewsProps {
  data: CustomReviewsData;
}

/**
 * `custom_reviews` home block — merchant-authored reviews.
 *
 * Twig's `<salla-slider>` of review cards becomes the theme's own
 * {@link TestimonialsCarousel} (the same one `custom-testimonials` uses), with
 * `profile_img` mapped to the card avatar and `stars` to the star row.
 */
export const CustomReviews = memo(function CustomReviews({ data }: CustomReviewsProps) {
  const { t } = useTranslation();
  const { title, reviews = [] } = data;
  if (!reviews.length) return null;

  const items: TestimonialItem[] = reviews.map((review) => ({
    avatar: review.profile_img,
    name: review.name,
    text: review.text,
    stars: Number(review.stars) || 0,
  }));

  return (
    <TestimonialsCarousel
      items={items}
      title={title || t('blocks.home.testimonials', 'Customer reviews')}
    />
  );
});
