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

/** Declarations with `!important` kept, so tests can prove a rule outranks the SDK. */
function importantDeclarations(root: Root, selector: string): Record<string, string> {
  const decls: Record<string, string> = {};
  root.walkRules((rule) => {
    if (rule.selectors.includes(selector)) {
      rule.walkDecls((decl) => {
        decls[decl.prop] = `${decl.value}${decl.important ? ' !important' : ''}`;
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
    expect(base['border-color']).toBe('var(--color-primary)');
    expect(base['background-color']).toBe('transparent');
    expect(base.color).toBe('var(--color-primary)');
    // `display` must stay out of this rule: the product-page button relies on
    // `hidden sm:inline-flex`.
    expect(base.display).toBeUndefined();

    const hover = declarations(root, '.btn--wishlist:hover:not(:disabled)');
    expect(hover['border-color']).toBe('var(--color-primary)');
    expect(hover['background-color']).toBe('var(--color-primary)');
    expect(hover.color).toBe('var(--color-primary-reverse)');
  });

  it('keeps the primary outline important over the engine and turns only the saved heart red', async () => {
    const root = await compileElement('buttons.scss');
    const compound = importantDeclarations(root, '.btn--wishlist.s-button-element');

    expect(compound.margin).toBe('0 !important');
    expect(compound['border-color']).toBe('var(--color-primary) !important');
    expect(compound['background-color']).toBe('transparent !important');
    expect(compound.color).toBe('var(--color-primary) !important');
    expect(compound.fill).toBe('currentColor');

    const hover = importantDeclarations(
      root,
      '.btn--wishlist.s-button-element:hover:not(:disabled)'
    );
    expect(hover['border-color']).toBe('var(--color-primary) !important');
    expect(hover['background-color']).toBe('var(--color-primary) !important');
    expect(hover.color).toBe('var(--color-primary-reverse) !important');

    const saved = importantDeclarations(root, '.btn--wishlist.s-button-element.is-added');
    expect(saved.color).toBe('#ef4444 !important');
    // Saved keeps the primary frame: only the heart turns red.
    expect(saved['border-color']).toBeUndefined();
    expect(saved['background-color']).toBeUndefined();
    expect(declarations(root, '.btn--wishlist.is-added').color).toContain('rgb(239 68 68');

    const savedHover = importantDeclarations(
      root,
      '.btn--wishlist.s-button-element.is-added:hover:not(:disabled)'
    );
    expect(savedHover['border-color']).toBe('var(--color-primary) !important');
    expect(savedHover.color).toBe('var(--color-primary-reverse) !important');
  });

  it('gives the product page and quick view share buttons the same outlined circle', async () => {
    const product = await compile('product.scss');
    const quickView = await compile('quick-view.scss');

    const shareButton = (root: Root, selector: string) => {
      const base = importantDeclarations(root, selector);
      expect(base['border-radius']).toBe('9999px');
      expect(base.width).toBe('2.5rem');
      expect(base.height).toBe('2.5rem');
      expect(base.display).toBe('inline-flex');
      expect(base.margin).toBe('0px');
      expect(base['border-color']).toBe('var(--color-primary) !important');
      expect(base['background-color']).toBe('transparent !important');
      expect(base.color).toBe('var(--color-primary) !important');
      expect(base.fill).toBe('currentColor');

      const hover = importantDeclarations(root, `${selector}:hover:not(:disabled)`);
      expect(hover['border-color']).toBe('var(--color-primary) !important');
      expect(hover['background-color']).toBe('var(--color-primary) !important');
      expect(hover.color).toBe('var(--color-primary-reverse) !important');
    };

    shareButton(product, '.product-details__share-row .s-social-share-btn.s-button-element');
    shareButton(quickView, '.quick-view__actions .s-social-share-btn.s-button-element');

    // The deferred hydration wrapper carries an inline 100% width until hydrated;
    // keep the share trigger hugging its own circle.
    expect(
      importantDeclarations(product, '.product-details__share-row > div:first-child').width
    ).toBe('auto !important');
    expect(
      importantDeclarations(quickView, '.quick-view__actions > div:first-child').width
    ).toBe('auto !important');
  });

  it('gives the floating gallery buttons the primary circle with a flat neutral share trigger', async () => {
    const product = await compile('product.scss');
    const button = declarations(product, '.product-gallery__bar-btn');

    expect(button['border-radius']).toBe('9999px');
    expect(button.width).toBe('2.5rem');
    expect(button.height).toBe('2.5rem');
    expect(button['border-color']).toBe('var(--color-primary)');
    expect(button['background-color']).toBe('transparent');
    expect(button.color).toBe('var(--color-primary)');
    expect(button['box-shadow']).toBeUndefined();

    const wrapper = importantDeclarations(product, '.product-gallery__bar-actions > div');
    expect(wrapper.width).toBe('auto !important');
    expect(wrapper.display).toBe('inline-flex');

    const inner = importantDeclarations(product, '.product-gallery__bar-btn .s-social-share-btn');
    expect(inner.margin).toBe('0px');
    expect(inner.border).toBe('0 !important');
    expect(inner['background-color']).toBe('transparent !important');
    expect(inner.color).toBe('inherit !important');
    expect(inner.fill).toBe('currentColor');

    const icon = declarations(product, '.product-gallery__bar-btn .s-social-share-btn span svg');
    expect(icon.width).toBe('1.25rem');
    expect(icon.height).toBe('1.25rem');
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
