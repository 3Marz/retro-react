import { memo } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { getCdnImageUrl } from '@salla.sa/twilight-theme-engine/utils/cdn-image';

interface Category {
  id?: number | string;
  url?: string;
  image?: string;
  icon?: string;
  name?: string;
}

export interface CategoriesData {
  title?: string;
  categories?: Category[];
  position?: number;
  [key: string]: unknown;
}

export interface CategoriesProps {
  data: CategoriesData;
}

/**
 * `categories` home block — the Twig theme's "shop by category" circles.
 *
 * The dropdown's `categories` source resolves to category objects with
 * `url` / `name` / `image` / `icon` (the same shape `main-links` receives when
 * `show_cats` is on). Styling: utilities here, `.cat-entry-br` in
 * `04-components/home-blocks.scss`.
 */
export const Categories = memo(function Categories({ data }: CategoriesProps) {
  const { title, categories = [] } = data;
  if (!categories.length) return null;

  return (
    <div className="container">
      {title && (
        <div className="s-block__title">
          <div className="right-side">
            <h2 className="section-title">{title}</h2>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-1.5 md:gap-x-4 gap-y-6">
        {categories.map((category, index) => (
          <Link
            key={category.id ?? category.url ?? index}
            to={category.url || '#'}
            className="cat-entry-br group w-full justify-self-center text-text-color flex flex-col gap-2 p-1 items-center justify-between"
          >
            <div className="group-hover:scale-105 transition ease-out md:w-24 md:h-24 w-20 h-20 flex justify-center items-center text-xl rounded-full bg-base-50 overflow-hidden shadow-sm border border-base-200">
              {category.image ? (
                <img
                  src={getCdnImageUrl(category.image, { width: 192 }) ?? category.image}
                  className="w-full h-full transition object-cover"
                  width="96"
                  height="96"
                  // The name right after it names the link; an alt would say it twice.
                  alt=""
                  loading={index < 6 ? 'eager' : 'lazy'}
                  decoding="async"
                />
              ) : category.icon ? (
                <i className={`${category.icon} text-3xl`} aria-hidden="true" />
              ) : null}
            </div>

            <div className="text-center text-sm md:font-bold line-clamp-2">
              <span title={category.name}>{category.name}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
});
