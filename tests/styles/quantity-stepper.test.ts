// @vitest-environment node
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import postcss, { type Root } from 'postcss';
import tailwindcss from 'tailwindcss';

const themeRoot = fileURLToPath(new URL('../../', import.meta.url));
const tailwindConfig = createRequire(import.meta.url)(`${themeRoot}tailwind.config.cjs`);

async function compile(relativePath: string): Promise<Root> {
  const { css } = sass.compile(`${themeRoot}app/styles/${relativePath}`);
  const result = await postcss([
    tailwindcss({ ...tailwindConfig, content: [{ raw: '' }] }),
  ]).process(css, { from: undefined });
  return result.root;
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

describe('global quantity stepper', () => {
  it('draws the minimal pill without coloured increase/decrease discs', async () => {
    const root = await compile('04-components/quantity-stepper.scss');
    const container = declarations(root, '.s-quantity-input .s-quantity-input-container');

    expect(container.display).toBe('flex');
    expect(container.height).toBe('2.5rem');
    expect(container['align-items']).toBe('stretch');
    expect(container['justify-content']).toBe('space-around');
    expect(container['border-radius']).toBe('9999px');
    expect(container['border-color']).toBe('var(--base-200)');
    expect(container['background-color']).toBe('var(--base-50)');

    const button = declarations(root, '.s-quantity-input .s-quantity-input-button');
    expect(button.width).toBe('2.5rem');
    expect(button['background-color']).toBe('transparent');
    expect(button['border-width']).toBe('0px');
    expect(button.color).toBe('var(--text-color)');
    expect(button.fill).toBe('var(--text-color)');

    const hover = declarations(
      root,
      '.s-quantity-input .s-quantity-input-button:hover:not(:disabled)'
    );
    expect(hover.fill).toBe('var(--color-primary)');
    expect(hover.color).toBe('var(--color-primary)');

    const input = declarations(root, '.s-quantity-input .s-quantity-input-input');
    expect(input.width).toBe('3rem');
    expect(input['border-width']).toBe('0px');
    expect(input['background-color']).toBe('transparent');
    expect(input['text-align']).toBe('center');
    expect(input['font-weight']).toBe('700');

    // The old brand-coloured discs are gone: no increase/decrease rules remain.
    root.walkRules((rule) => {
      expect(rule.selector).not.toMatch(/increase-button|decrease-button/);
    });
  });

  it('locks both stepper shapes at max=1', async () => {
    const root = await compile('04-components/quantity-stepper.scss');

    for (const selector of [
      '.s-quantity-input[max="1"] input',
      'salla-quantity-input[max="1"] .s-quantity-input input',
    ]) {
      const input = declarations(root, selector);
      expect(input['pointer-events']).toBe('none');
      expect(input.opacity).toBe('0.5');
    }

    for (const selector of [
      '.s-quantity-input[max="1"] .s-quantity-input-button',
      'salla-quantity-input[max="1"] .s-quantity-input .s-quantity-input-button',
    ]) {
      expect(declarations(root, selector).cursor).toBe('not-allowed');
    }
  });

  it('fits the cart and sticky-bar columns to the 130px stepper', async () => {
    const cart = await compile('04-components/cart.scss');
    const product = await compile('04-components/product.scss');

    // 2 × 40px buttons + 48px input + 2px border = 130px.
    expect(declarations(cart, '.cart-titles span span:first-child').width).toBe('130px');
    expect(
      declarations(cart, '.cart-item__controls .s-quantity-input .s-quantity-input-container').width
    ).toBe('130px');
    expect(
      declarations(product, '.sticky-product-bar__quantity .s-quantity-input-container')['max-width']
    ).toBe('130px');
  });
});
