import { memo } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { getCdnImageUrl } from '@salla.sa/twilight-theme-engine/utils/cdn-image';
import { ScrollCarousel } from '../common';

interface LinkItem {
  url?: string;
  icon?: string;
  image?: string;
  title?: string;
  link_title?: string;
  link_subtitle?: string;
}

interface Category {
  url?: string;
  icon?: string;
  image?: string;
  name?: string;
}

export interface MainLinksProps {
  data: {
    links?: LinkItem[];
    categories?: Category[];
    show_cats?: boolean;
    show_controls?: boolean;
    auto_play?: boolean;
    is_slider?: boolean;
    rounded_links?: boolean;
    centered_force?: boolean;
    custom_classes?: string;
    vertical_links?: boolean;
    grayscale_links?: boolean;
    simplified_links?: boolean;
    merge_links_with_top_component?: boolean;
    title?: string;
    description?: string;
    position?: number;
    [key: string]: unknown;
  };
}

/** Fewer links than fit still sit in the middle, as master's slider does. */
const MAIN_LINKS_SLIDER_CONFIG = { centerInsufficientSlides: true };

export const MainLinks = memo(function MainLinks({ data }: MainLinksProps) {
  const { t } = useTranslation();

  const {
    links = [],
    categories = [],
    show_cats: showCats = false,
    show_controls: showControls = false,
    title,
  } = data;

  const items = showCats ? categories : links;
  if (!items.length) return null;

  const heading = title ? (
    <h2 className="section-title s-block--categories__title">{title}</h2>
  ) : undefined;

  return (
    <div className="container">
      <ScrollCarousel
        heading={heading}
        prevLabel={t('blocks.home.reviews_prev', 'Previous')}
        nextLabel={t('blocks.home.reviews_next', 'Next')}
        showControls={showControls}
        autoPlay={Boolean(data.auto_play)}
        sliderConfig={MAIN_LINKS_SLIDER_CONFIG}
      >
        {items.map((item, index) => {
          const itemTitle = showCats
            ? (item as Category).name
            : (item as LinkItem).title || (item as LinkItem).link_title;
          const itemIcon = showCats ? (item as Category).icon : (item as LinkItem).icon;
          const itemImage = showCats ? (item as Category).image : (item as LinkItem).image;
          const itemUrl = item.url || '#';

          if (!itemTitle && !showCats) return null;

          return (
            <div
              // A static settings list with no id; the url is used where one
              // exists: see .react-doctor/false-positives.md.
              // react-doctor-disable-next-line react-doctor/no-array-index-as-key
              key={itemUrl === '#' ? index : itemUrl}
              className="slide--one-eighth"
            >
              <Link to={itemUrl} className="slide--cat-entry">
                {/* The item's image when it has one, filling the circle; its icon
                    otherwise. */}
                <span className="slide--cat-entry__media">
                  {itemImage ? (
                    <img
                      // The photo fills a square card (up to ~200px), so take
                      // the CDN's 400px copy for 2x screens, not the original upload.
                      src={getCdnImageUrl(itemImage, { width: 400 }) ?? itemImage}
                      width="64"
                      height="64"
                      // The title right after it names the link; an alt would say it twice.
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  ) : itemIcon ? (
                    <i className={itemIcon} />
                  ) : null}
                </span>
                <h2>
                  <span>{itemTitle}</span>
                </h2>
              </Link>
            </div>
          );
        })}
      </ScrollCarousel>
    </div>
  );
});
