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
  const { css } = sass.compile(`${themeRoot}app/styles/04-components/cart.scss`);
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

describe('cart item image', () => {
  it('is larger and follows the theme product image ratio option', () => {
    const base = declarations('.cart-item__media');
    expect(base.width).toBe('7rem');
    expect(base['aspect-ratio']).toMatch(/^1\s*\/\s*1$/);

    expect(
      declarations('.product-card-img--landscape .cart-item__media')['aspect-ratio']
    ).toMatch(/^4\s*\/\s*3$/);
    expect(
      declarations('.product-card-img--portrait .cart-item__media')['aspect-ratio']
    ).toMatch(/^3\s*\/\s*4$/);
    expect(declarations('.product-card-img--auto .cart-item__media')['aspect-ratio']).toBe('auto');
    expect(declarations('.product-card-img--auto .cart-item__media img').height).toBe('auto');
  });
});

describe('cart page summary (engine CartSummary)', () => {
  it('gives the sidebar cards the old base-50 bordered frame', () => {
    const card = declarations('.cart-page .main-content + .sticky > .shadow-default');
    expect(card['background-color']).toContain('var(--base-50)');
    expect(card['border-color']).toContain('var(--base-200)');
    expect(card['border-radius']).toBe('1rem');
    expect(card['box-shadow']).toBeTruthy();
  });

  it('uses the Twig base-size summary heading and old label tone', () => {
    const heading = declarations(
      '.cart-page .main-content + .sticky > .shadow-default.transition-height > h2'
    );
    expect(heading['font-size']).toBe('1rem');

    const label = declarations(
      '.cart-page .main-content + .sticky > .shadow-default.transition-height span.text-gray-500'
    );
    expect(label.color).toBe('var(--text-color)');
    expect(label.opacity).toBe('0.7');
  });

  it('scopes the styling to the cart page, not the header summary', () => {
    expect(declarations('.cart .shadow-default.transition-height')).toEqual({});
    expect(declarations('.cart #free-shipping')).toEqual({});
  });
});
