import { memo, type CSSProperties } from 'react';
import type { ProductsListSource } from '@salla.sa/twilight-theme-engine/api/product';
import { ProductsSlider } from './ProductsSlider';

interface ProductsConfig {
  source?: string;
  source_value?: number | number[] | null;
}

export interface ProductSliderRetroData {
  top_margin?: boolean;
  bg_color?: string;
  text_color?: string;
  title?: string;
  products?: unknown;
  display_all_url?: string;
  position?: number;
  [key: string]: unknown;
}

export interface ProductSliderRetroProps {
  data: ProductSliderRetroData;
}

function hasValue(value: ProductsConfig['source_value']): boolean {
  return Array.isArray(value) ? value.length > 0 : value !== null && value !== undefined;
}

/**
 * The Twig block's `products` field arrives either as the API's
 * `{ source, source_value }` config or as an array of product objects. With no
 * selection the Twig slider fell back to its default (latest) list, so do the same.
 */
function resolveProducts(value: unknown): { source: ProductsListSource; source_value?: number | number[] } {
  if (Array.isArray(value)) {
    const ids = value
      .map((item) =>
        item && typeof item === 'object' ? Number((item as { id?: unknown }).id) : Number(item)
      )
      .filter((id) => Number.isFinite(id) && id > 0);
    return ids.length ? { source: 'selected', source_value: ids } : { source: 'latest' };
  }

  if (value && typeof value === 'object' && 'source' in value) {
    const config = value as ProductsConfig;
    if (config.source === 'selected' && !hasValue(config.source_value)) {
      return { source: 'latest' };
    }
    if (config.source) {
      return {
        source: config.source as ProductsListSource,
        source_value: (config.source_value ?? undefined) as number | number[] | undefined,
      };
    }
  }

  return { source: 'latest' };
}

/**
 * `product-slider-retro` home block — a coloured band around the products
 * carousel. Reuses the theme's {@link ProductsSlider} (ScrollCarousel + themed
 * cards) instead of the Twig `<salla-products-slider>`; `bg_color` paints the
 * band and `text_color` styles the title, count and arrows through
 * `--slider-text-color`.
 *
 * Styling: `.s-block--product-slider-retro` in `04-components/home-blocks.scss`.
 */
export const ProductSliderRetro = memo(function ProductSliderRetro({
  data,
}: ProductSliderRetroProps) {
  const { bg_color: background, text_color: textColor, title, display_all_url, position } = data;

  const style = {
    backgroundColor: background,
    '--slider-text-color': textColor,
  } as CSSProperties;

  return (
    // `py-10` (not a container `my-10`) so the band's background covers the
    // spacing: a child's vertical margins would collapse straight through this
    // div and paint the gap in the page colour, which is what Twig's `flex`
    // section avoided.
    <div className="product-slider-retro w-full py-10" style={style}>
      <div className="container relative">
        <ProductsSlider
          data={{
            products: resolveProducts(data.products),
            title,
            display_all_url,
            position,
          }}
        />
      </div>
    </div>
  );
});
