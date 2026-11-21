import { memo } from 'react';
import { blockFlag } from '../../lib/blockValue';

interface Feature {
  icon?: string;
  title?: string;
  sub_title?: string;
}

export interface StoreFeaturesData {
  dark_bg?: boolean;
  top_margin?: boolean;
  features?: Feature[];
  position?: number;
  [key: string]: unknown;
}

export interface StoreFeaturesProps {
  data: StoreFeaturesData;
}

/**
 * `store-feat-retro` home block — the Twig theme's four-column feature strip.
 *
 * `dark_bg` paints the band with the brand colour and flips the icons/text to
 * `base-100`; the outline halo is the Twig theme's own (`s-feat-*-outline` in
 * `04-components/home-blocks.scss`).
 */
export const StoreFeatures = memo(function StoreFeatures({ data }: StoreFeaturesProps) {
  const darkBg = blockFlag(data.dark_bg, true);
  const { features = [] } = data;
  if (!features.length) return null;

  return (
    <div className="container w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 sm:gap-8">
      {features.map((feature, index) => (
        <div
          key={`${index}-${feature.title ?? ''}`}
          className={`flex flex-col gap-2 items-center ${
            darkBg ? 'text-base-100' : 'text-primary'
          }`}
        >
          <div
            className={`s-feat-icon ${
              darkBg ? 'border-base-100 s-feat-base-outline' : 'border-primary s-feat-primary-outline'
            }`}
          >
            {feature.icon && <i className={`${feature.icon} text-3xl`} />}
          </div>
          <h2 className="font-bold text-lg text-center">{feature.title}</h2>
          {feature.sub_title && (
            <p className="opacity-85 text-center">{feature.sub_title}</p>
          )}
        </div>
      ))}
    </div>
  );
});
