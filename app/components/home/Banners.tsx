import { memo } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { SallaSlider } from '@salla.sa/twilight-components-react/slider';
import { blockFlag } from '../../lib/blockValue';

interface Banner {
  image?: string;
  url?: string;
  title?: string;
}

export interface BannersData {
  full_banners?: boolean;
  top_margin?: boolean;
  rounded_banners?: boolean;
  banners?: Banner[];
  position?: number;
  [key: string]: unknown;
}

export interface BannersProps {
  data: BannersData;
}

/**
 * `banners_brutal` home block — a centered banner carousel.
 *
 * Uses the `SallaSlider` wrapper (not a raw `<salla-slider>` tag) with the
 * Twig block's settings: `full_banners` lets the strip run edge to edge,
 * `rounded_banners` rounds each image. Styling lives on the wrapper
 * (`s-block--banners_brutal`).
 */
export const Banners = memo(function Banners({ data }: BannersProps) {
  const { store } = useTwilight();
  const { banners = [], full_banners: fullBanners, rounded_banners: rounded } = data;
  const position = data.position ?? 1;
  const fullBleed = blockFlag(fullBanners, true);
  const isRounded = blockFlag(rounded, true);

  if (!banners.length) return null;

  return (
    <div className={fullBleed ? 'overflow-hidden' : 'container'}>
      <SallaSlider
        type="carousel"
        autoPlay
        pagination
        centered
        showControls={false}
        id={`brutal-banner-${position}`}
        className="banner-slider"
      >
        <div slot="items">
          {banners.map((banner, index) => (
            <div key={`${index}-${banner.image ?? ''}`} className="w-full !px-[0.625rem]">
              <Link to={banner.url || '#'}>
                <img
                  loading={index === 0 ? 'eager' : 'lazy'}
                  src={banner.image}
                  className={`w-full object-contain ${isRounded ? 'rounded-xl' : ''}`}
                  alt={banner.title || `${store?.name ?? ''} banner-slider-${index}`}
                />
              </Link>
            </div>
          ))}
        </div>
      </SallaSlider>
    </div>
  );
});
