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

describe('footer_is_dark (body.footer-is-dark)', () => {
  // The footer's own background/text colors for this setting moved into the
  // Footer component itself (@salla.sa/twilight-theme-engine/layout) along
  // with the rest of its structure -- see that package's own
  // Footer.test.tsx for the equivalent "Raed palette, not a generic Tailwind
  // shade" regression guard. What's left compiled here is just the one piece
  // still theme-owned: the footer-menu item colors, which depend on the
  // `--stacked` / `--inline` modifier classes this theme's own Footer usage
  // adds, not something the shared component could style itself.
  it('darkens the footer menu items, not a generic Tailwind shade', async () => {
    const root = await compile('footer.scss');

    const stacked = declarations(
      root,
      'body.footer-is-dark .store-footer__menu--stacked .s-menu-footer-item'
    );
    expect(stacked.color).toContain('rgb(255 255 255');

    const inline = declarations(
      root,
      'body.footer-is-dark .store-footer__menu--inline .s-menu-footer-item'
    );
    expect(inline.color).toContain('rgb(255 255 255');
    expect(inline['border-color']).toBe('rgb(255 255 255 / 0.1)');
  });
});

describe('topnav_is_dark (body.topnav-is-dark)', () => {
  it('darkens the header top bar like the Twig Raed .top-navbar', async () => {
    const root = await compile('header.scss');

    const topnav = declarations(root, 'body.topnav-is-dark .site-header__topnav');
    expect(topnav['background-color']).toContain('rgb(29 31 31'); // dark #1D1F1F
    expect(topnav.color).toContain('rgb(209 213 219'); // gray-300
  });

});

describe('header_bg_color (both layouts)', () => {
  it('paints the safe area, bar and lite intro row from the merchant colour', async () => {
    const root = await compile('header.scss');

    expect(declarations(root, '.site-header__safe-area')['background-color']).toContain(
      'var(--header-bg-color)'
    );
    expect(declarations(root, '.site-header__bar')['background-color']).toContain(
      'var(--header-bg-color)'
    );
    expect(declarations(root, '.site-header__intro')['background-color']).toContain(
      'var(--header-bg-color)'
    );
  });

  it('flips the foreground to white for dark backgrounds', async () => {
    const root = await compile('header.scss');

    expect(declarations(root, '.site-header--on-dark .site-header__bar').color).toContain(
      'rgb(255 255 255'
    );
    expect(
      declarations(root, '.site-header--on-dark .site-header__bar .header-action').color
    ).toContain('rgb(255 255 255');
    expect(
      declarations(root, '.site-header--on-dark .site-header__mainmenu-row')['border-color']
    ).toBe('rgb(255 255 255 / 0.1)');
    expect(
      declarations(root, '.site-header--on-dark .site-header__intro-title').color
    ).toContain('rgb(255 255 255');

    // Web components: the cart icon reads its internal `--color-text`, which
    // follows the host's currentColor in both variants; the guest account icon
    // hardcodes a gray fill, so it needs the explicit dark-mode fill.
    expect(
      declarations(root, '.site-header__bar salla-cart-summary.header-action')['--color-text']
    ).toBe('currentColor');
    expect(
      declarations(
        root,
        '.site-header--on-dark .site-header__actions .s-user-menu-login-btn svg'
      ).fill
    ).toBe('#fff');
  });

  it('leaves the theme foreground alone for light backgrounds', async () => {
    const root = await compile('header.scss');

    // No white-forcing background rule is left behind for the light variant.
    expect(declarations(root, '.site-header--on-light .site-header__bar')).toEqual({});
  });
});
