import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { StarIcon } from '../icons';
import { ScrollCarousel } from './ScrollCarousel';

export interface TestimonialItem {
  avatar?: string;
  name?: string;
  text?: string;
  stars?: number;
}

const MAX_STARS = 5;
const STAR_POSITIONS = Array.from({ length: MAX_STARS }, (_, position) => position + 1);

function TestimonialCard({
  item,
  index,
  className = '',
}: {
  item: TestimonialItem;
  index: number;
  className?: string;
}) {
  const { t } = useTranslation();
  const name = item.name?.trim();
  const stars = Math.max(0, Math.min(MAX_STARS, Math.round(Number(item.stars ?? 0))));

  return (
    <figure className={['testimonial-card', className].filter(Boolean).join(' ')}>
      <div className="testimonial-card__head">
        {item.avatar ? (
          <img
            className="testimonial-card__avatar"
            src={item.avatar}
            alt={name ?? `testimonial-${index}`}
            width={96}
            height={96}
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        ) : (
          name && (
            <span className="testimonial-card__avatar is-initial" aria-hidden="true">
              {name.charAt(0)}
            </span>
          )
        )}

        <div className="testimonial-card__meta">
          {stars > 0 && (
            <span
              className="testimonial-card__stars"
              role="img"
              aria-label={`${stars} ${t('blocks.home.count_of', 'of')} ${MAX_STARS}`}
            >
              {STAR_POSITIONS.map((position) => (
                <StarIcon
                  key={position}
                  className={position <= stars ? 'is-on' : undefined}
                  aria-hidden="true"
                />
              ))}
            </span>
          )}
          {name && <b className="testimonial-card__name">{name}</b>}
        </div>
      </div>

      <blockquote className="testimonial-card__text">{item.text}</blockquote>
    </figure>
  );
}

export interface TestimonialsCarouselProps {
  items: TestimonialItem[];
  title: string;
  description?: string;
}

/**
 * Customer reviews as whole cards in the shared {@link ScrollCarousel}:
 * three in the container on desktop, with the arrows beside the title and
 * none at all when every review fits. Shared by both testimonial blocks —
 * `custom-testimonials` ({@link CustomTestimonials}) and `custom_reviews`
 * ({@link CustomReviews}) — so the two always look the same.
 *
 * Card design is Twig's `custom_reviews`: a large avatar beside the star row
 * and name at the top, then the review text. Styling:
 * `04-components/home-blocks.scss` (`.s-testimonials` / `.testimonial-card`).
 */
export function TestimonialsCarousel({ items, title, description }: TestimonialsCarouselProps) {
  const { t } = useTranslation();

  if (!items.length) return null;

  return (
    <div className="s-testimonials container">
      <ScrollCarousel
        heading={
          <>
            <h2 className="section-title">{title}</h2>
            {description && <p className="s-testimonials__desc">{description}</p>}
          </>
        }
        prevLabel={t('blocks.home.reviews_prev', 'Previous')}
        nextLabel={t('blocks.home.reviews_next', 'Next')}
      >
        {items.map((item, index) => (
          // A static settings list whose items have no id: see
          // .react-doctor/false-positives.md.
          // react-doctor-disable-next-line react-doctor/no-array-index-as-key
          <TestimonialCard key={`${index}-${item.name ?? ''}`} item={item} index={index} />
        ))}
      </ScrollCarousel>
    </div>
  );
}
