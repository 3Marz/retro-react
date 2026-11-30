// @vitest-environment node
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import postcss, { type Root } from 'postcss';
import tailwindcss from 'tailwindcss';

const themeRoot = fileURLToPath(new URL('../../', import.meta.url));
const tailwindConfig = createRequire(import.meta.url)(`${themeRoot}tailwind.config.cjs`);

async function compile(): Promise<Root> {
  const { css } = sass.compile(`${themeRoot}app/styles/04-components/footer.scss`);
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

/** Declarations of a selector, ignoring rules inside `@media`. */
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

describe('footer skin (master)', () => {
  it('paints the default (dark) footer in the primary dark with base-100 text', async () => {
    const root = await compile();
    const footer = declarations(root, '.store-footer');
    const inner = declarations(root, '.store-footer__inner');

    expect(footer['background-color']).toBe('var(--color-primary-dark)');
    expect(footer.color).toBe('var(--base-100)');
    expect(inner['background-color']).toBe('var(--color-primary-dark)');
    expect(inner['border-color'] ?? inner['border-bottom-color']).toBe('var(--color-primary)');
  });

  it('switches to base-50 / text-color for the light footer', async () => {
    const root = await compile();
    const footer = declarations(root, 'body.footer-is-light .store-footer');
    const inner = declarations(
      root,
      'body.footer-is-light .store-footer .store-footer__inner'
    );

    expect(footer['background-color']).toBe('var(--base-50)');
    expect(footer.color).toBe('var(--text-color)');
    expect(inner['background-color']).toBe('var(--base-50)');
    expect(inner['border-bottom-color']).toBe('var(--base-200)');
  });

  it('uses master’s 88px / 112px logo frame', async () => {
    const root = await compile();
    const logo = baseDeclarations(root, '.store-footer__logo-mark');

    expect(logo.width).toBe('5.5rem');
    expect(logo.height).toBe('5.5rem');
  });

  it('gives the localization trigger master’s rounded-gray pill', async () => {
    const root = await compile();
    const pill = declarations(root, '.store-footer__localization');

    expect(pill['border-radius']).toBe('0.375rem');
    expect(pill.color).toContain('rgb(55 65 81');
    expect(declarations(root, 'body.footer-is-dark .store-footer__localization')['border-color']).toBe(
      'var(--base-100)'
    );
    expect(declarations(root, 'body.footer-is-light .store-footer .store-footer__localization')['border-color']).toBe(
      'var(--base-300)'
    );
  });

  it('keeps master’s muted copyright', async () => {
    const root = await compile();
    const copyright = baseDeclarations(root, '.store-footer__bottom .copyright-text');

    expect(copyright.color).toBe('var(--base-200)');
    expect(copyright['font-size']).toBe('0.75rem');
  });
});
