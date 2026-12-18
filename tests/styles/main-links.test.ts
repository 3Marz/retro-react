// @vitest-environment node
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, it, expect } from 'vitest';
import * as sass from 'sass';
import postcss, { type Root } from 'postcss';
import tailwindcss from 'tailwindcss';

const themeRoot = fileURLToPath(new URL('../../', import.meta.url));
const tailwindConfig = createRequire(import.meta.url)(`${themeRoot}tailwind.config.cjs`);

// `home-blocks.scss` uses `@extend` on classes defined in `slider.scss`, so the
// whole sheet is compiled once (as the browser gets it) and reused.
let root: Root;

beforeAll(async () => {
  const { css } = sass.compile(`${themeRoot}app/styles/app.scss`);
  const result = await postcss([
    tailwindcss({ ...tailwindConfig, content: [{ raw: '' }] }),
  ]).process(css, { from: undefined });
  root = result.root;
});

/** Declarations of a selector, ignoring rules inside `@media`. */
function baseDeclarations(selector: string): Record<string, string> {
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

function declarations(selector: string): Record<string, string> {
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

describe('section titles', () => {
  it('uses one shared typography class at weight 900', () => {
    const title = declarations('.section-title');
    expect(title['font-weight']).toBe('900');
    expect(title.color).toBe('inherit');
  });

  it('lets engine `.s-block__title h2` headings share the same rule', () => {
    const title = declarations('.s-block__title h2');
    expect(title['font-weight']).toBe('900');
  });
});

describe('main-links block', () => {
  it('lays every link out as a square photo card', () => {
    const card = baseDeclarations('.s-block--main-links .slide--cat-entry');

    expect(card['aspect-ratio']).toBe('1 / 1');
    expect(card['border-radius']).toBe('var(--br, 1.25rem)');
    expect(card.position).toBe('relative');
    expect(card.overflow).toBe('hidden');
    expect(card.height).toBe('auto');
  });

  it('washes the photo with the primary colour', () => {
    const wash = declarations('.s-block--main-links .slide--cat-entry::before');

    expect(wash['background-color']).toBe('var(--color-primary-dark)');
    expect(wash.opacity).toBe('0.45');
  });

  it('centres the name over the photo', () => {
    const title = declarations('.s-block--main-links .slide--cat-entry h2');

    expect(title.color).toBe('var(--base-50)');
    expect(title['font-weight']).toBe('400');
  });

  it('underlines the name on hover, growing from 0 to full width', () => {
    const card = baseDeclarations('.s-block--main-links .slide--cat-entry');
    const title = declarations('.s-block--main-links .slide--cat-entry h2 span');
    const hover = declarations('.s-block--main-links .slide--cat-entry:hover h2 span');

    // Master sets the underline's colour on the card (`--text-color: base-100`),
    // so the line stays light over the photo.
    expect(card['--text-color']).toBe('var(--base-100)');
    expect(title['background-image']).toBe(
      'linear-gradient(var(--text-color), var(--text-color))'
    );
    expect(title['background-size']).toBe('0% 1px');
    expect(title.transition).toBe('background-size 300ms');
    expect(hover['background-size']).toBe('100% 1px');
  });

  it('fills the card with the photo under the wash', () => {
    const media = declarations('.s-block--main-links .slide--cat-entry__media:has(img)');
    const img = declarations('.s-block--main-links .slide--cat-entry img');

    expect(media.position).toBe('absolute');
    expect(img['object-fit']).toBe('cover');
    expect(img.width).toBe('100%');
  });

  it('shows three per row on phones, four from `sm`, six on desktop', () => {
    const slide = baseDeclarations('.s-block--main-links .slide--one-eighth');

    // The shared carousel's gap is part of the width.
    expect(slide.flex).toBe('0 0 calc((100% - 1.5rem) / 3)');
    expect(slide.width).toBe('auto');

    const widths: string[] = [];
    root.walkAtRules('media', (atRule) => {
      if (!atRule.params.includes('min-width')) return;
      atRule.walkRules((rule) => {
        if (rule.selectors.includes('.s-block--main-links .slide--one-eighth')) {
          rule.walkDecls('flex-basis', (decl) => widths.push(decl.value));
        }
      });
    });
    expect(widths).toContain('calc((100% - 2.25rem) / 4)');
    expect(widths).toContain('calc((100% - 3rem) / 4)');
    expect(widths).toContain('calc((100% - 7.5rem) / 6)');
  });
});
