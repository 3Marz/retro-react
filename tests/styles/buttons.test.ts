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
  it('uses master rounded-neo for regular buttons', async () => {
    const root = await compileElement('buttons.scss');
    expect(declarations(root, '.btn')['border-radius']).toBe('var(--br, 1.25rem)');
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

  it('uses the same outlined circle for header and footer social links', async () => {
    const header = await compile('header.scss');
    const footer = await compile('footer.scss');

    for (const [root, selector] of [
      [header, '.site-header__social .s-social-link a'],
      [footer, '.store-footer .social-link'],
    ] as const) {
      const decls = declarations(root, selector);
      expect(decls.width).toBe('2rem');
      expect(decls.height).toBe('2rem');
      expect(decls['border-radius']).toBe('9999px');
      expect(decls['background-color']).toContain('rgb(255 255 255');
    }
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
