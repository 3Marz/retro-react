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

function declarationsInMedia(
  root: Root,
  selector: string,
  media: string
): Record<string, string> {
  const decls: Record<string, string> = {};
  root.walkRules((rule: Rule) => {
    if (!rule.selectors.includes(selector)) return;
    const parent = rule.parent;
    if (!parent || parent.type !== 'atrule' || parent.name !== 'media') return;
    if (parent.params !== media) return;
    rule.walkDecls((decl) => {
      decls[decl.prop] = decl.value;
    });
  });
  return decls;
}

describe('account page theme alignment', () => {
  it('renders the profile header with the old dots background instead of the gradient', async () => {
    const root = await compile('02-generic/common.scss');

    const dots = declarations(root, '.dots-bg');
    expect(dots['--c1']).toBe('var(--base-200)');
    expect(dots['--c2']).toBe('var(--base-100)');
    expect(dots.background).toContain('conic-gradient');

    const profile = declarations(root, '.profile-header');
    expect(profile['--c1']).toBe('var(--base-200)');
    expect(profile.background).toContain('conic-gradient');

    const profileWithEngineClass = declarations(root, '.profile-header.gradient-bg');
    expect(profileWithEngineClass.background).toContain('conic-gradient');
  });

  it('gives the account sidebar and cards the theme surface and border', async () => {
    const root = await compile('04-components/user-pages.scss');
    const scope = 'body:has(.profile-header)';

    const sidebar = declarations(root, `${scope} .sidebar`);
    expect(sidebar['background-color']).toBe('var(--base-50)');
    expect(sidebar['border-color']).toBe('var(--base-200)');

    const card = declarations(root, `${scope} .main-content .bg-white.rounded-md`);
    expect(card['background-color']).toBe('var(--base-50)');
    expect(card.border).toContain('var(--base-200)');

    const bg = declarations(root, `${scope} .main-content .bg-white`);
    expect(bg['background-color']).toBe('var(--base-50)');

    const settings = declarations(
      root,
      `${scope} .main-content .s-user-settings-section`
    );
    expect(settings['background-color']).toBe('var(--base-50)');
    expect(settings['border-color']).toBe('var(--base-200)');

    const orderHeader = declarations(
      root,
      `${scope} .main-content table.min-w-full.rounded-md.overflow-hidden`
    );
    expect(orderHeader['background-color']).toBe('var(--base-50)');
    expect(orderHeader.border).toContain('var(--base-200)');
  });

  it('clips the order row surface inside the rounded cells on desktop', async () => {
    const root = await compile('04-components/user-pages.scss');
    const scope = 'body:has(.profile-header) .main-content';
    const desktop = '(min-width: 768px)';

    const row = declarationsInMedia(root, `${scope} .s-orders-table-tbody-tr`, desktop);
    expect(row['background-color']).toBe('transparent');
    expect(row['border-width']).toBe('0');
    expect(row.outline).toBe('0');

    const cell = declarationsInMedia(root, `${scope} .s-orders-table-tbody-tr-td`, desktop);
    expect(cell['background-color']).toBe('var(--base-50)');
    expect(cell['border-block']).toBe('1px solid var(--base-200)');

    const first = declarationsInMedia(
      root,
      `${scope} .s-orders-table-tbody-tr-td:first-child`,
      desktop
    );
    expect(first['border-start-start-radius']).toBe('var(--s-radius, 0.375rem)');
    expect(first['border-end-start-radius']).toBe('var(--s-radius, 0.375rem)');

    const last = declarationsInMedia(
      root,
      `${scope} .s-orders-table-tbody-tr-td:last-child`,
      desktop
    );
    expect(last['border-start-end-radius']).toBe('var(--s-radius, 0.375rem)');
    expect(last['border-end-end-radius']).toBe('var(--s-radius, 0.375rem)');
  });

  it('aligns the user menu dropdown and list to the theme colours with a base-200 border', async () => {
    const root = await compile('04-components/user-menu.scss');

    // The dropdown wrapper is the visible panel; the theme puts the surface
    // and border there (the SDK list itself only contributes padding).
    const menu = declarations(root, '.s-user-menu-wrapper .s-user-menu-dropdown');
    expect(menu['background-color']).toBe('var(--base-50)');
    expect(menu['border-color']).toBe('var(--base-200)');
    expect(menu.color).toBe('var(--text-color)');

    const list = declarations(
      root,
      '.s-user-menu-wrapper .s-user-menu-dropdown .s-user-menu-dropdown-list'
    );
    expect(list.color).toBe('var(--text-color)');

    const link = declarations(
      root,
      '.s-user-menu-wrapper .s-user-menu-dropdown .s-user-menu-dropdown-list .s-user-menu-dropdown-item a'
    );
    expect(link.color).toBe('var(--text-color)');
    const linkHover = declarations(
      root,
      '.s-user-menu-wrapper .s-user-menu-dropdown .s-user-menu-dropdown-list .s-user-menu-dropdown-item a:hover'
    );
    expect(linkHover['background-color']).toBe('var(--base-100)');
  });
});
