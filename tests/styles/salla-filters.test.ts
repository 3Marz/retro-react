// @vitest-environment node
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import postcss, { type Root, type Rule } from 'postcss';
import tailwindcss from 'tailwindcss';

const themeRoot = fileURLToPath(new URL('../../', import.meta.url));
const tailwindConfig = createRequire(import.meta.url)(`${themeRoot}tailwind.config.cjs`);

async function compile(file: string): Promise<Root> {
  const { css } = sass.compile(`${themeRoot}app/styles/${file}`);
  const result = await postcss([
    tailwindcss({ ...tailwindConfig, content: [{ raw: '' }] }),
  ]).process(css, { from: undefined });
  return result.root;
}

function declarations(root: Root, selector: string): Record<string, string> {
  const decls: Record<string, string> = {};
  root.walkRules((rule: Rule) => {
    if (!rule.selectors.includes(selector)) return;
    rule.walkDecls((decl) => {
      decls[decl.prop] = decl.value;
    });
  });
  return decls;
}

describe('salla-filters theme styling', () => {
  it('spaces the filter widgets apart and frames each as a rounded theme card', async () => {
    const root = await compile('04-components/product-list.scss');

    const host = declarations(root, 'body salla-filters');
    expect(host.display).toBe('flex');
    expect(host['flex-direction']).toBe('column');
    expect(host.gap).toBe('1rem');

    const widget = declarations(root, 'body salla-filters > .s-filters-widget-container');
    expect(widget['background-color']).toBe('var(--base-50)');
    expect(widget['border-color']).toBe('var(--base-200)');
    expect(widget['border-radius']).toBe('var(--br, 1.25rem)');
    expect(widget['margin-bottom']).toBe('0');
    expect(widget.padding).toBe('1rem 1.25rem');
    expect(widget.color).toBe('var(--text-color)');
  });

  it('themes the filter controls inside each widget', async () => {
    const root = await compile('04-components/product-list.scss');
    const scope = 'body salla-filters > .s-filters-widget-container';

    expect(declarations(root, `${scope} .s-filters-widget-title`).color).toBe(
      'var(--text-color)'
    );
    expect(declarations(root, `${scope} .s-filters-option-name`).color).toBe(
      'var(--text-color)'
    );
    expect(declarations(root, `${scope} .s-filters-checkbox`)['border-color']).toBe(
      'var(--base-200)'
    );
    expect(declarations(root, `${scope} .s-filters-radio`)['border-color']).toBe(
      'var(--base-200)'
    );
    expect(declarations(root, `${scope} .s-filters-radio`)['background-color']).toBe(
      'var(--base-50)'
    );
    expect(declarations(root, `${scope} .s-filters-widget-search-input`)['border-color']).toBe(
      'var(--base-200)'
    );
    expect(declarations(root, `${scope} .s-price-range-bar`)['background-color']).toBe(
      'var(--base-200)'
    );
    expect(
      declarations(root, `${scope} .s-price-range-number-input`)['border-color']
    ).toBe('var(--base-200)');
  });
});
