// @vitest-environment node
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import postcss, { type Root } from 'postcss';
import tailwindcss from 'tailwindcss';

const themeRoot = fileURLToPath(new URL('../../', import.meta.url));
const tailwindConfig = createRequire(import.meta.url)(`${themeRoot}tailwind.config.cjs`);

async function compile(file: string): Promise<Root> {
  const { css } = sass.compile(`${themeRoot}app/styles/04-components/${file}`);
  const result = await postcss([
    tailwindcss({ ...tailwindConfig, content: [{ raw: '' }] }),
  ]).process(css, { from: undefined });
  return result.root;
}

/** Declarations of a selector, ignoring rules inside `@media` (the card's
 *  top is overridden there for larger screens). */
function baseDeclarations(root: Root, selector: string): Record<string, string> {
  const decls: Record<string, string> = {};
  root.walkRules((rule) => {
    if (!rule.selectors.includes(selector)) return;
    let parent = rule.parent;
    while (parent) {
      if (parent.type === 'atrule' && parent.name === 'media') return;
      parent = parent.parent;
    }
    rule.walkDecls((decl) => {
      decls[decl.prop] = decl.value;
    });
  });
  return decls;
}

function declarations(root: Root, selector: string): Record<string, string> {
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

describe('promotion chip', () => {
  it('paints the product-page and quick-view chip with the brand colour', async () => {
    const root = await compile('slider.scss');
    const chip = declarations(root, '.promotion-title');

    expect(chip['background-color']).toBe('var(--color-primary)');
    expect(chip.color).toBe('var(--base-100)');
    expect(chip['border-radius']).toBe('9999px');
    expect(chip['font-size']).toBe('0.75rem');
    expect(chip['font-weight']).toBe('700');
    expect(chip['padding-top']).toBe('0.375rem');
  });

  it('gives the product-card badge the same skin', async () => {
    const root = await compile('product.scss');
    const chip = baseDeclarations(root, '.product-card-promotion');

    expect(chip['background-color']).toBe('var(--color-primary)');
    expect(chip.color).toBe('var(--base-100)');
    expect(chip['border-radius']).toBe('9999px');
    expect(chip['font-size']).toBe('0.75rem');
    expect(chip['font-weight']).toBe('700');
    expect(chip['padding-top']).toBe('0.375rem');
  });

  it('keeps the product-card badge position as it was', async () => {
    const root = await compile('product.scss');
    const chip = baseDeclarations(root, '.product-card-promotion');

    expect(chip.position).toBe('absolute');
    expect(chip.top).toBe('0.175rem');
    expect(chip.left).toBe('50%');
    expect(chip.transform).toBe('translateX(-50%)');
    expect(chip['z-index']).toBe('4');
  });

  it('recolours the engine card badge too, where it is still rendered', async () => {
    const root = await compile('product.scss');
    const badge = declarations(root, '.s-product-card-promotion-title');

    expect(badge['background-color']).toBe('var(--color-primary)');
    expect(badge.color).toBe('var(--base-100)');
  });
});
