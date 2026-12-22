// @vitest-environment node
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import postcss, { type Root, type AtRule } from 'postcss';
import tailwindcss from 'tailwindcss';

const themeRoot = fileURLToPath(new URL('../../', import.meta.url));
const tailwindConfig = createRequire(import.meta.url)(`${themeRoot}tailwind.config.cjs`);

async function compile(): Promise<Root> {
  const { css } = sass.compile(`${themeRoot}app/styles/04-components/product-list.scss`);
  const result = await postcss([
    tailwindcss({ ...tailwindConfig, content: [{ raw: '' }] }),
  ]).process(css, { from: undefined });
  return result.root;
}

function declarations(root: Root, selector: string, media: string | null = null) {
  const decls: Record<string, string> = {};
  root.walkRules((rule) => {
    if (!rule.selectors.includes(selector)) return;
    const parent = rule.parent?.type === 'atrule' ? (rule.parent as AtRule) : null;
    const params = parent?.name === 'media' ? parent.params : null;
    if (params !== media) return;
    rule.walkDecls((decl) => {
      decls[decl.prop] = decl.value;
    });
  });
  return decls;
}

describe('product list page cards', () => {
  it('uses a 0.75rem add-to-cart button label on desktop listing cards', async () => {
    const root = await compile();
    const button = declarations(
      root,
      '.s-products-list-page .s-product-card .s-product-card-content-footer .s-button-btn',
      '(min-width: 768px)'
    );

    expect(button['font-size']).toBe('0.75rem');
  });
});
