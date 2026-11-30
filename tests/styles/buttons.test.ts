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

async function compileElement(file: string): Promise<Root> {
  const { css } = sass.compile(`${themeRoot}app/styles/03-elements/${file}`);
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

describe('shared button system', () => {
  it('unifies regular buttons as the product-card pill', async () => {
    const root = await compileElement('buttons.scss');
    const base = declarations(root, '.btn');

    expect(base['border-radius']).toBe('9999px');
    expect(base['border-width']).toBe('1px');
    expect(base['border-style']).toBe('solid');
    expect(base['border-color']).toContain('rgb(229 231 235');
    expect(declarations(root, '.btn--quantity')['border-width']).toBe('0px');
    expect(declarations(root, '.btn--circle-gray')['border-width']).toBe('0px');
    expect(declarations(root, '.btn--collapse')['border-radius']).toBe('9999px');
    expect(declarations(root, '.btn--collapse')['border-color']).toBe('var(--base-300)');
  });

  it('shapes every Salla button as a bordered pill (master neo-button)', async () => {
    const root = await compileElement('neo-button.scss');
    const base = declarations(root, '.s-button-btn.s-button-element');

    expect(base['border-radius']).toBe('9999px');
    expect(base['font-weight']).toBe('400');
    expect(base['border-width']).toBe('1px');
    expect(base['border-style']).toBe('solid');

    // Solid fills get a border in the fill's colour, light a visible neutral.
    expect(declarations(root, '.s-button-btn.s-button-primary')['border-color']).toBe(
      'var(--color-primary)'
    );
    expect(declarations(root, '.s-button-btn.s-button-light')['border-color']).toBe(
      'var(--base-300)'
    );
    // Outline fills follow their colour.
    expect(declarations(root, '.s-button-btn.s-button-primary-outline')['border-color']).toBe(
      'var(--color-primary)'
    );
    // Text-shaped / borderless fills stay borderless.
    expect(declarations(root, '.s-button-btn.s-button-fill-none')['border-width']).toBe('0px');
  });

  it('gives the product-card quick view the add-to-cart colours', async () => {
    const root = await compile('product.scss');
    const base = declarations(
      root,
      '.s-product-card .s-product-card-content-footer .product-card-quick-view.s-button-icon'
    );

    expect(base['border-radius']).toBe('9999px');
    expect(base['border-color']).toBe('var(--color-primary)');
    expect(base['background-color']).toBe('transparent');
    expect(base.color).toBe('var(--color-primary)');
  });

  it('gives every wishlist heart the same outlined circle', async () => {
    const root = await compileElement('buttons.scss');
    const base = declarations(root, '.btn--wishlist');

    expect(base['border-radius']).toBe('9999px');
    expect(base.width).toBe('2.5rem');
    expect(base.height).toBe('2.5rem');
    expect(base['border-color']).toContain('rgb(229 231 235');
    expect(base['background-color']).toContain('rgb(255 255 255');
    // `display` must stay out of this rule: the product-page button relies on
    // `hidden sm:inline-flex`.
    expect(base.display).toBeUndefined();

    expect(declarations(root, '.btn--wishlist:hover:not(:disabled)')['background-color']).toBe(
      'var(--color-primary)'
    );
  });

  it('keeps the header social circles while the footer uses master’s borderless icons', async () => {
    const header = await compile('header.scss');
    const footer = await compile('footer.scss');

    for (const selector of ['.site-header__social .s-social-link a']) {
      const decls = declarations(header, selector);
      expect(decls.width).toBe('2rem');
      expect(decls.height).toBe('2rem');
      expect(decls['border-radius']).toBe('9999px');
      expect(decls['background-color']).toContain('rgb(255 255 255');
    }

    const social = declarations(footer, '.store-footer .s-social-link a');
    expect(social['border-style']).toBe('none');

    const icon = declarations(footer, '.store-footer .s-social-link a svg');
    expect(icon.width).toBe('1.25rem');
    expect(icon.height).toBe('1.25rem');

    expect(
      declarations(footer, '.store-footer .s-social-link a:hover svg')['--tw-scale-x']
    ).toBe('1.1');
  });

  it('fills header actions and gallery buttons with the brand colour on hover', async () => {
    const header = await compile('header.scss');
    const product = await compile('product.scss');

    expect(declarations(header, '.header-action:hover')['background-color']).toBe(
      'var(--color-primary)'
    );
    expect(declarations(product, '.product-gallery__bar-btn:hover')['background-color']).toBe(
      'var(--color-primary)'
    );
  });
});
