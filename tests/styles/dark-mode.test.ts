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
  // Master's footer skin: a primary-dark band with base-100 text, not a generic
  // Tailwind shade. The menu items inherit it rather than hard-coding white.
  it('paints the dark footer with the primary palette', async () => {
    const root = await compile('footer.scss');

    const footer = declarations(root, '.store-footer');
    expect(footer['background-color']).toBe('var(--color-primary-dark)');
    expect(footer.color).toBe('var(--base-100)');

    const inner = declarations(root, '.store-footer__inner');
    expect(inner['background-color']).toBe('var(--color-primary-dark)');
    expect(inner['border-color'] ?? inner['border-bottom-color']).toBe('var(--color-primary)');

    // Menu items inherit the footer's colour, so no white rule of their own.
    expect(
      declarations(root, '.store-footer__menu--stacked .s-menu-footer-item').color
    ).toBeUndefined();
    expect(
      declarations(root, '.store-footer__menu--inline .s-menu-footer-item').color
    ).toBeUndefined();
  });
});

describe('topnav_is_dark (body.topnav-is-dark)', () => {
  it('darkens the header top bar like the Twig Raed .top-navbar', async () => {
    const root = await compile('header.scss');

    const topnav = declarations(root, 'body.topnav-is-dark .site-header__topnav');
    expect(topnav['background-color']).toContain('rgb(29 31 31'); // dark #1D1F1F
    expect(topnav.color).toContain('var(--base-50)');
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

  it('paints the lite nav drawer head and the mobile strip behind its handle with the header colour', async () => {
    const root = await compile('header.scss');

    expect(
      declarations(root, '.site-nav-drawer-root--lite .site-nav-drawer__head')['background-color']
    ).toBe('var(--header-bg-color)');

    const strip = declarations(root, '.site-nav-drawer-root--lite .site-nav-drawer');
    expect(strip['background-image']).toContain('var(--header-bg-color)');
    expect(strip['background-size']).toBe('100% 1.125rem');
    expect(strip['background-repeat']).toBe('no-repeat');

    // The handle pill itself keeps its neutral colour instead of being painted.
    expect(
      declarations(root, '.site-nav-drawer-root--lite .site-nav-drawer::before')
    ).toEqual({});
  });

  it('turns the lite drawer head controls white on dark header colours', async () => {
    const root = await compile('header.scss');

    expect(
      declarations(
        root,
        '.site-nav-drawer-root--lite.site-nav-drawer-root--on-dark .site-nav-drawer__close'
      ).color
    ).toBe('#fff');
    expect(
      declarations(
        root,
        '.site-nav-drawer-root--lite.site-nav-drawer-root--on-dark .site-nav-drawer__back'
      ).color
    ).toBe('#fff');
  });
});
