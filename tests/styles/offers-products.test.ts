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
  it('shows one 80% offer per view, centred with its neighbours peeking', () => {
    const slide = declarations('.offers-products__slide');
    const first = declarations('.offers-products__slide:first-child');
    const last = declarations('.offers-products__slide:last-child');

    expect(String(slide.flex ?? slide['flex-basis'] ?? '')).toContain('80%');
    expect(slide['scroll-snap-align']).toBe('center');
    expect(first['margin-inline-start']).toBe('10%');
    expect(last['margin-inline-end']).toBe('10%');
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

  it('puts the arrows on the card’s sides, not in a footer row', () => {
    const foot = declarations('.s-block--offers-products .scroll-carousel__foot');

    expect(foot.position).toBe('absolute');
    expect(foot.margin ?? foot['margin-top']).toBe('0px');
  });
});
