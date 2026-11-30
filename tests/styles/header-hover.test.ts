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

describe('header link hover', () => {
  // The header's links keep their colour and dim a little: changing them to the
  // brand colour read as a different, much louder state.
  const linkSelectors: [file: string, selector: string][] = [
    ['header.scss', '.site-nav-drawer__link:hover'],
    ['header.scss', '.site-nav-drawer__loc:hover'],
    ['header.scss', '.site-header__topnav-menu a:hover'],
    ['header.scss', '.site-header__topnav-action:hover'],
    ['header.scss', '.site-header__topnav-contact:hover'],
    ['header.scss', '.site-header--default .site-header__mainmenu .s-menu-root-level > a:hover'],
    ['header.scss', '.site-header--default .site-header__mainmenu .s-menu-sub-menu a:hover'],
    ['menus.scss', '.main-menu li > a:hover'],
  ];

  it.each(linkSelectors)('%s: %s dims without changing colour', async (file, selector) => {
    const root = await compile(file);
    const decls = declarations(root, selector);

    expect(decls.opacity, selector).toBe('0.8');
    expect(decls.color, selector).toBeUndefined();
  });

  it('keeps the dark header’s menu links white on hover', async () => {
    const root = await compile('header.scss');

    expect(
      declarations(root, '.site-header--on-dark .site-header__mainmenu .s-menu-root-level > a')
        .color
    ).toContain('rgb(255 255 255');
    expect(
      declarations(
        root,
        '.site-header--on-dark .site-header__mainmenu .s-menu-root-level > a:hover'
      ).color
    ).toBeUndefined();
  });

  // Underline the label, not the (flex) row or a submenu caret, and fade the
  // line in: the line is laid out transparent, hover only colours it.
  const underlinedSelectors: [file: string, base: string, hover: string][] = [
    [
      'header.scss',
      '.site-nav-drawer__link span',
      '.site-nav-drawer__link:hover span',
    ],
    ['header.scss', '.site-header__topnav-menu a', '.site-header__topnav-menu a:hover'],
    ['header.scss', '.site-nav-drawer__browse-all', '.site-nav-drawer__browse-all:hover'],
    [
      'header.scss',
      '.site-header--default .site-header__mainmenu .s-menu-root-level > a span',
      '.site-header--default .site-header__mainmenu .s-menu-root-level > a:hover span',
    ],
    [
      'header.scss',
      '.site-header--default .site-header__mainmenu .s-menu-sub-menu a span',
      '.site-header--default .site-header__mainmenu .s-menu-sub-menu a:hover span',
    ],
  ];

  it.each(underlinedSelectors)('%s: %s fades in a low underline', async (file, base, hover) => {
    const root = await compile(file);
    const baseDecls = declarations(root, base);
    const hoverDecls = declarations(root, hover);

    expect(baseDecls['text-decoration-line']).toBe('underline');
    expect(baseDecls['text-decoration-thickness']).toBe('1px');
    expect(baseDecls['text-underline-offset']).toBe('6px');
    expect(baseDecls['text-decoration-color']).toBe('transparent');

    const transition =
      baseDecls.transition ??
      `${baseDecls['transition-property'] ?? ''} ${baseDecls['transition-duration'] ?? ''}`;
    expect(transition).toContain('text-decoration-color');

    expect(hoverDecls['text-decoration-color']).toBe('currentColor');
  });

  it('never underlines the link row itself, so a submenu caret stays plain', async () => {
    const header = await compile('header.scss');
    expect(
      declarations(
        header,
        '.site-header--default .site-header__mainmenu .s-menu-root-level > a'
      )['text-decoration-line']
    ).toBeUndefined();

    const menus = await compile('menus.scss');
    expect(declarations(menus, '.main-menu li > a:hover')['text-decoration-line']).toBe('none');
  });
});
