// @vitest-environment node
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, it, expect } from 'vitest';
import * as sass from 'sass';
import postcss, { type Root } from 'postcss';
import tailwindcss from 'tailwindcss';

const themeRoot = fileURLToPath(new URL('../../', import.meta.url));
const tailwindConfig = createRequire(import.meta.url)(`${themeRoot}tailwind.config.cjs`);

let root: Root;

beforeAll(async () => {
  const { css } = sass.compile(`${themeRoot}app/styles/app.scss`);
  const result = await postcss([
    tailwindcss({ ...tailwindConfig, content: [{ raw: '' }] }),
  ]).process(css, { from: undefined });
  root = result.root;
});

function declarations(selector: string): Record<string, string> {
  const decls: Record<string, string> = {};
  root.walkRules((rule) => {
    if (rule.selectors.includes(selector)) {
      rule.walkDecls((decl) => {
        decls[decl.prop] = decl.value;
      });
    }
  });
  return decls;
}

describe('offers-products', () => {
  it('gives each offer 80% of the SDK slider, with neighbours peeking', () => {
    const slide = declarations(
      '.s-block--offers-products salla-slider .offers-products__slide'
    );
    const frame = declarations('.offers-products__slide');

    expect(String(slide.flex ?? slide['flex-basis'] ?? '')).toContain('80%');
    expect(slide.width).toBe('80%');
    expect(frame['flex-direction']).toBe('column');
    expect(frame.gap).toBe('1rem');
  });

  it('keeps master’s muted struck-through old price', () => {
    const old = declarations('.discount-product-card__price span');

    expect(old['text-decoration-line']).toBe('line-through');
    expect(old['font-size']).toBe('0.875rem');
  });

  it('makes the quick view the outlined pill', () => {
    const quick = declarations('.discount-product-card__quick-view.s-button-icon');

    expect(quick['border-radius']).toBe('9999px');
    expect(quick['border-color']).toBe('var(--color-primary)');
    expect(quick.width).toBe('2.5rem');
  });
});

describe('discount product card image ratio', () => {
  it('follows the theme setting, square by default', () => {
    expect(declarations('.discount-product-card__image')['aspect-ratio']).toBe(
      'var(--discount-product-img-ratio, 1/1)'
    );
    expect(
      declarations('.product-card-img--landscape .discount-product-card__image')[
        '--discount-product-img-ratio'
      ]
    ).toBe('4 / 3');
    expect(
      declarations('.product-card-img--portrait .discount-product-card__image')[
        '--discount-product-img-ratio'
      ]
    ).toBe('3 / 4');
  });
});

describe('scroll carousel slides', () => {
  it('stretch to the tallest slide, so every card reaches the row bottom', () => {
    expect(declarations('.scroll-carousel .swiper-slide').height).toBe('auto');
  });

  it('shows every slide before the SDK slider hydrates', () => {
    const slide = declarations('.scroll-carousel salla-slider:not(.hydrated) > [slot=items] > *');

    expect(slide.display).toBe('block');
    expect(slide['flex-shrink']).toBe('0');
  });
});
