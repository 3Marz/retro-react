// @vitest-environment node
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import postcss, { type Root, type Rule } from 'postcss';
import tailwindcss from 'tailwindcss';

const themeRoot = fileURLToPath(new URL('../../', import.meta.url));
const tailwindConfig = createRequire(import.meta.url)(`${themeRoot}tailwind.config.cjs`);

let compiled: Promise<Root> | undefined;

function compile(): Promise<Root> {
  compiled ??= (async () => {
    const { css } = sass.compile(`${themeRoot}app/styles/app.scss`);
    const result = await postcss([
      tailwindcss({ ...tailwindConfig, content: [{ raw: '' }] }),
    ]).process(css, { from: undefined });
    return result.root;
  })();
  return compiled;
}

function declarations(root: Root, selector: string): Record<string, string> {
  const decls: Record<string, string> = {};
  root.walkRules((rule: Rule) => {
    if (rule.selectors.includes(selector)) {
      rule.walkDecls((decl) => {
        decls[decl.prop] = decl.value;
      });
    }
  });
  return decls;
}

describe('banners_brutal', () => {
  it('cancels the SDK arrow gutter so the banner fills the wrapper and stays centered', async () => {
    const root = await compile();
    const swiper = declarations(root, '.s-block--banners_brutal .swiper');

    expect(swiper.display).toBe('block');
    expect(swiper['margin-inline']).toBe('-0.625rem');
    expect(swiper['padding-inline']).toBe('0');
  });

  it('puts the pagination below the banner strip instead of over it', async () => {
    const root = await compile();
    const pagination = declarations(
      root,
      '.s-block--banners_brutal .swiper-pagination-bullets.swiper-pagination-horizontal'
    );

    expect(pagination.position).toBe('static');
    expect(pagination.inset).toBe('auto');
    expect(pagination.display).toBe('flex');
    expect(pagination['align-items']).toBe('center');
    expect(pagination['justify-content']).toBe('center');
    expect(pagination.gap).toBe('0.5rem');
    expect(pagination.width).toBe('100%');
    expect(pagination.height).toBe('auto');
    expect(pagination.margin).toBe('0.75rem 0 0');
    expect(pagination.transform).toBe('none');
  });

  it('styles outside pagination dots for the page background and hides a lone locked dot', async () => {
    const root = await compile();

    const bullet = declarations(
      root,
      '.s-block--banners_brutal .swiper-pagination-bullet'
    );
    expect(bullet.width).toBe('0.5rem');
    expect(bullet.height).toBe('0.5rem');
    expect(bullet.margin).toBe('0');
    expect(bullet['border-radius']).toBe('9999px');
    expect(bullet['background-color']).toBe('var(--base-200)');
    expect(bullet.opacity).toBe('1');

    const active = declarations(
      root,
      '.s-block--banners_brutal .swiper-pagination-bullet-active'
    );
    expect(active.width).toBe('1.5rem');
    expect(active['background-color']).toBe('var(--color-primary)');

    expect(
      declarations(root, '.s-block--banners_brutal .swiper-pagination-lock').display
    ).toBe('none');
  });
});
