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

describe('horizontal product card', () => {
  const card = '.s-product-card-horizontal.s-product-card-entry';

  it('uses the merchant card border colour, not a fixed gray border', () => {
    expect(
      allDeclarations('.s-product-card.s-product-card-entry')['border-color']
    ).toBe('var(--product-card-border-color)');
  });

  it('uses a square, rounded image tile instead of the photo shape', () => {
    const image = allDeclarations(`${card} .s-product-card-image`);

    expect(image['aspect-ratio']).toBe('1/1');
    expect(image['border-radius']).toBe('0.75rem');
    expect(image.flex).toBe('none');
    expect(image.overflow).toBe('hidden');
  });

  it('fills the tile with the photo', () => {
    const anchor = allDeclarations(`${card} .s-product-card-image > a`);
    expect(anchor.width).toBe('100%');
    expect(anchor.height).toBe('100%');

    // The engine Image wrapper carries an inline aspect-ratio; stretch it over
    // the square tile instead of letting the photo set the height.
    const wrapper = allDeclarations(`${card} .s-product-card-image [style*=aspect-ratio]`);
    expect(wrapper.position).toBe('absolute');
    expect(wrapper.inset).toBe('0');
    expect(wrapper['aspect-ratio']).toBe('auto');

    const img = allDeclarations(`${card} .s-product-card-image img`);
    expect(img['object-fit']).toBe('cover');
    expect(img.width).toBe('100%');
    expect(img.height).toBe('100%');
  });

  it('keeps the content column flush: no engine padding or bottom margin', () => {
    const content = allDeclarations(`${card} .s-product-card-content`);

    expect(content.padding).toMatch(/^0(px)?$/);
    expect(content['margin-bottom']).toMatch(/^0(px)?$/);
    expect(content['min-width']).toMatch(/^0(px)?$/);
    expect(content.flex).toBe('1 1 0%');
  });

  it.each([
    ['landscape', /^4\s*\/\s*3$/],
    ['portrait', /^3\s*\/\s*4$/],
    ['square', /^1\s*\/\s*1$/],
  ])('follows the %s product image ratio option', (mode, ratio) => {
    const image = allDeclarations(
      `.product-card-img--${mode} .s-product-card-horizontal.s-product-card-entry .s-product-card-image`
    );
    expect(image['aspect-ratio']).toMatch(ratio);
  });

  it('lets auto keep the photo shape instead of collapsing the tile', () => {
    const auto =
      '.product-card-img--auto .s-product-card-horizontal.s-product-card-entry .s-product-card-image';
    expect(allDeclarations(auto)['aspect-ratio']).toBe('auto');
    expect(allDeclarations(`${auto} [style*=aspect-ratio]`).position).toBe('static');
    expect(allDeclarations(`${auto} img`).height).toBe('auto');
  });

  it('removes the hidden wishlist wrapper from the footer instead of leaving its slot', () => {
    const wrapper = allDeclarations(
      '.s-product-card .s-button-wrap:has(.s-product-card-wishlist-btn)'
    );
    expect(wrapper.display).toBe('none');
  });
});

describe('product add-to-cart with quick buy', () => {
  it('stacks the fast-checkout button under add-to-cart on larger screens', () => {
    const main = allDeclarations('.product-form .s-add-product-button-main');
    expect(main['flex-direction']).toBe('column');

    const add = allDeclarations(
      '.product-form .s-add-product-button-main:not(.w-full) > salla-button'
    );
    expect(add.width).toBe('100%');

    const buyNow = allDeclarations(
      '.product-form .s-add-product-button-main .s-add-product-button-mini-checkout'
    );
    expect(buyNow.width).toBe('100%');
    expect(buyNow.flex).toBe('none');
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
