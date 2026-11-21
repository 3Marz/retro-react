import { memo } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { settingString } from '../../lib/settingValue';

interface Banner {
  image?: string;
  url?: string;
  title?: string;
}

export interface SquareBannerData {
  banners?: Banner[];
  position?: number;
  [key: string]: unknown;
}

export interface SquareBannerProps {
  data: SquareBannerData;
}

/**
 * `square-banner-brutal` home block — the Twig theme's six-tile photo mosaic.
 *
 * Tiles 2 and 3 (zero-based) span both columns, on top of the 2-column phone
 * grid / 4-column desktop grid. The image fills each tile as a CSS background;
 * `squar_photo_bg_image_size` picks `cover` or `contain` (the React theme's
 * default is `contain`, as in the existing square-photos block).
 *
 * A CSS background has no alt text, so the title (or the store name) labels the
 * link for assistive tech.
 */
export const SquareBanner = memo(function SquareBanner({ data }: SquareBannerProps) {
  const { store, theme } = useTwilight();
  const { banners = [] } = data;
  const settings = theme?.settings as Record<string, unknown> | undefined;
  const backgroundSize =
    settingString(settings?.squar_photo_bg_image_size) === 'cover' ? 'cover' : 'contain';

  if (!banners.length) return null;

  return (
    <div className="container">
      <div className="grid w-full h-[50rem] md:h-[45rem] grid-cols-2 grid-rows-8 md:grid-cols-4 md:grid-rows-4 gap-4">
        {banners.map((banner, index) => (
          <Link
            key={`${index}-${banner.image ?? ''}`}
            to={banner.url || '#'}
            aria-label={banner.title || `${store?.name ?? ''} banner ${index + 1}`}
            className={`text-text-color relative p-4 group flex justify-start items-end rounded-2xl bg-center bg-no-repeat row-span-2 ${
              index === 2 || index === 3 ? 'col-span-2' : ''
            }`}
            style={{
              backgroundImage: banner.image ? `url(${banner.image})` : undefined,
              backgroundSize,
            }}
          >
            <span className="absolute w-full h-full top-0 left-0 bg-gradient-to-t from-base-100 to-transparent from-5% to-45%" />
            <span className="z-1 flex items-center gap-3 text-sm md:text-base">
              {banner.title && <p className="font-bold">{banner.title}</p>}
              <i className="group-hover:ltr:translate-x-1 group-hover:rtl:-translate-x-1 rtl:rotate-180 transition sicon-arrow-right" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
});
