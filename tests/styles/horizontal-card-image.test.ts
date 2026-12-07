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
  const { css } = sass.compile(`${themeRoot}app/styles/04-components/product.scss`);
  const result = await postcss([
    tailwindcss({ ...tailwindConfig, content: [{ raw: '' }] }),
  ]).process(css, { from: undefined });
  root = result.root;
});

function rules(): Map<string, string> {
  const found = new Map<string, string>();
  root.walkRules((rule) => {
    const decls: string[] = [];
    rule.walkDecls(
      (d) => void decls.push(`${d.prop}: ${d.value}${d.important ? ' !important' : ''}`)
    );
    found.set(rule.selector.replace(/\s+/g, ' '), decls.join('; '));
  });
  return found;
}

/** Declarations of a selector across every rule that matches it. */
function allDeclarations(selector: string): Record<string, string> {
  const decls: Record<string, string> = {};
  root.walkRules((rule) => {
    if (!rule.selectors.includes(selector)) return;
    rule.walkDecls((d) => {
      decls[d.prop] = d.value;
    });
  });
  return decls;
}

describe('horizontal product card image', () => {
  it("keeps the photo's own shape without the store's unified image height, as Twig does", () => {
    const css = rules();
    const box =
      '.s-product-card-horizontal:not(.s-product-card-fit-height, .featured-products__column-body *) .s-product-card-image:has(img)';
    expect(css.get(box)).toBe('aspect-ratio: auto');
    expect(css.get(`${box} [style*=aspect-ratio]`)).toBe('aspect-ratio: auto !important');
    expect(css.get(`${box} img`)).toBe('height: auto');
  });

  it('fills the unified-height box with the photo', () => {
    const css = rules();
    expect(
      css.get('.s-product-card-horizontal.s-product-card-fit-height .s-product-card-image')
    ).toBe('aspect-ratio: auto');
  });
});

describe('vertical product card image ratio', () => {
  const fixed =
    '[class*=product-card-img--]:not(.product-card-img--auto) .s-product-card-vertical .s-product-card-image';

  it('sizes the tile by its width, so it does not grow with the row', () => {
    const image = allDeclarations(fixed);

    expect(image['aspect-ratio']).toBe('var(--product-card-img-ratio, 1/1)');
    expect(image.flex).toBe('0 0 auto');
    expect(image.height).toBe('auto');
    expect(image['max-height']).toBe('none');
    expect(image.width).toBe('100%');
  });

  it.each([
    [
      'landscape',
      '.product-card-img--landscape .s-product-card-vertical .s-product-card-image',
      '4 / 3',
    ],
    [
      'portrait',
      '.product-card-img--portrait .s-product-card-vertical .s-product-card-image',
      '3 / 4',
    ],
  ])('takes the %s shape', (_name, selector, ratio) => {
    expect(allDeclarations(selector)['--product-card-img-ratio']).toBe(ratio);
  });

  it('keeps `auto` on the photo’s own shape', () => {
    const image = allDeclarations(
      '.product-card-img--auto .s-product-card-vertical:not(.s-product-card-fit-height) .s-product-card-image:has(img)'
    );

    expect(image['aspect-ratio']).toBe('auto');
    expect(image.flex).toBe('1 1 auto');
  });

  it('is portrait under `auto` for a store that unified its card heights', () => {
    const image = allDeclarations(
      '.product-card-img--auto .s-product-card-vertical.s-product-card-fit-height .s-product-card-image'
    );

    expect(image['--product-card-img-ratio']).toBe('3 / 4');
    expect(image.flex).toBe('0 0 auto');
  });
});

describe('vertical product card spacing', () => {
  it('gives the title, price and actions one rhythm and pins the last two down', () => {
    const content = allDeclarations('.s-product-card-vertical .s-product-card-content');
    const main = allDeclarations('.s-product-card-vertical .s-product-card-content-main');
    const footer = allDeclarations('.s-product-card-vertical .s-product-card-content-footer');

    expect(content['row-gap']).toBe('0.5rem');
    expect(main.flex).toBe('1 1 auto');
    expect(footer['margin-top']).toBe('0');
  });
});
