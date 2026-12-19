// @vitest-environment node
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import postcss, { type Root, type AtRule } from 'postcss';
import tailwindcss from 'tailwindcss';

const themeRoot = fileURLToPath(new URL('../../', import.meta.url));
const tailwindConfig = createRequire(import.meta.url)(`${themeRoot}tailwind.config.cjs`);
const PHONE = '(max-width: 767.98px)';

async function compile(): Promise<Root> {
  const { css } = sass.compile(`${themeRoot}app/styles/04-components/product.scss`);
  const result = await postcss([
    tailwindcss({ ...tailwindConfig, content: [{ raw: '' }] }),
  ]).process(css, { from: undefined });
  return result.root;
}

function declarations(root: Root, selector: string, media: string | null = null) {
  const decls: Record<string, string> = {};
  root.walkRules((rule) => {
    if (![...rule.selectors].includes(selector)) return;
    const parent = rule.parent?.type === 'atrule' ? (rule.parent as AtRule) : null;
    const params = parent?.name === 'media' ? parent.params : null;
    if (params !== media) return;
    rule.walkDecls((decl) => {
      decls[decl.prop] = decl.value;
    });
  });
  return decls;
}

describe('product card rating', () => {
  it('shrinks the SDK star row: 12px stars in a tight line, 11px review count', async () => {
    const root = await compile();

    const row = declarations(root, '.product-card-rating');
    expect(row.display).toBe('flex');
    expect(row['line-height']).toBe('0');

    const wrapper = declarations(root, '.product-card-rating .s-rating-stars-wrapper');
    expect(wrapper.gap).toBe('0px');
    expect(wrapper['min-height']).toBe('0');
    expect(wrapper['line-height']).toBe('1rem');

    const star = declarations(root, '.product-card-rating .s-rating-stars-btn-star');
    expect(star['padding-inline']).toBe('0');

    const svg = declarations(root, '.product-card-rating .s-rating-stars-btn-star svg');
    expect(svg.width).toBe('0.75rem');
    expect(svg.height).toBe('0.75rem');

    const reviews = declarations(root, '.product-card-rating .s-rating-stars-reviews');
    expect(reviews['margin-inline-start']).toBe('0.25rem');
    expect(reviews['font-size']).toBe('0.6875rem');
    expect(reviews['line-height']).toBe('1rem');
  });

  it('goes one step smaller on phones: 10px stars and 10px review count', async () => {
    const root = await compile();

    const svg = declarations(
      root,
      '.product-card-rating .s-rating-stars-btn-star svg',
      PHONE
    );
    expect(svg.width).toBe('0.625rem');
    expect(svg.height).toBe('0.625rem');

    const reviews = declarations(root, '.product-card-rating .s-rating-stars-reviews', PHONE);
    expect(reviews['margin-inline-start']).toBe('0.1875rem');
    expect(reviews['font-size']).toBe('0.625rem');
    expect(reviews['line-height']).toBe('0.875rem');
  });
});
