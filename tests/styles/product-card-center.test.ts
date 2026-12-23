// @vitest-environment node
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import postcss, { type Root } from 'postcss';
import tailwindcss from 'tailwindcss';

const themeRoot = fileURLToPath(new URL('../../', import.meta.url));
const tailwindConfig = createRequire(import.meta.url)(`${themeRoot}tailwind.config.cjs`);

async function compile(): Promise<Root> {
  const { css } = sass.compile(`${themeRoot}app/styles/04-components/product.scss`);
  const result = await postcss([
    tailwindcss({ ...tailwindConfig, content: [{ raw: '' }] }),
  ]).process(css, { from: undefined });
  return result.root;
}

function declarations(root: Root, selector: string): Record<string, string> {
  const decls: Record<string, string> = {};
  root.walkRules((rule) => {
    if (!rule.selectors.includes(selector)) return;
    rule.walkDecls((decl) => {
      decls[decl.prop] = decl.value;
    });
  });
  return decls;
}

describe('centered product card info', () => {
  it('centres the star row, prices and footer actions', async () => {
    const root = await compile();

    const main = declarations(
      root,
      '.center-product-card-info .s-product-card .s-product-card-content-main'
    );
    const sub = declarations(
      root,
      '.center-product-card-info .s-product-card .s-product-card-content-sub'
    );
    const footer = declarations(
      root,
      '.center-product-card-info .s-product-card .s-product-card-content-footer'
    );
    const rating = declarations(
      root,
      '.center-product-card-info .s-product-card .product-card-rating'
    );
    const titleLink = declarations(
      root,
      '.center-product-card-info .s-product-card .s-product-card-content-title a'
    );
    const startingPrice = declarations(
      root,
      '.center-product-card-info .s-product-card .s-product-card-starting-price'
    );

    expect(main['text-align']).toBe('center');
    expect(sub['justify-content']).toBe('center');
    expect(sub['text-align']).toBe('center');
    expect(footer['justify-content']).toBe('center');
    expect(footer['text-align']).toBe('center');
    expect(rating['justify-content']).toBe('center');
    expect(titleLink['text-align']).toBe('center');
    expect(startingPrice['justify-content']).toBe('center');
    expect(startingPrice['text-align']).toBe('center');
  });
});
