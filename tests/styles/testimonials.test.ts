// @vitest-environment node
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import postcss, { type Root, type Rule } from 'postcss';
import tailwindcss from 'tailwindcss';

const themeRoot = fileURLToPath(new URL('../../', import.meta.url));
const tailwindConfig = createRequire(import.meta.url)(`${themeRoot}tailwind.config.cjs`);

let compiled: Promise<Root> | undefined;

function compile(): Promise<Root> {
  compiled ??= (async () => {
    const { css } = sass.compile(`${themeRoot}app/styles/app.scss`);
    const result = await postcss([
      tailwindcss({ ...tailwindConfig, content: [{ raw: '' }] }),
    ]).process(css, { from: undefined });
    return result.root;
  })();
  return compiled;
}

function declarations(
  root: Root,
  selector: string,
  media: string | null = null
): Record<string, string> {
  const decls: Record<string, string> = {};
  root.walkRules((rule: Rule) => {
    if (!rule.selectors.includes(selector)) return;
    const parent = rule.parent;
    const params =
      parent && parent.type === 'atrule' && parent.name === 'media' ? parent.params : null;
    if (params !== media) return;
    rule.walkDecls((decl) => {
      decls[decl.prop] = decl.value;
    });
  });
  return decls;
}

const MOBILE = '(max-width: 767.98px)';

describe('custom testimonial cards (CustomTestimonials / CustomReviews)', () => {
  it('keeps the desktop card and heading sizes unchanged', async () => {
    const root = await compile();
    const card = declarations(root, '.testimonial-card');
    expect(card['min-height']).toBe('20rem');
    expect(card.padding).toBe('1rem');
    expect(card.gap).toBe('1.5rem');
    expect(card['border-width']).toBe('1px');
    expect(card['border-style']).toBe('solid');
    expect(card['border-color']).toBe('var(--base-200)');
    expect(declarations(root, '.testimonial-card__avatar').width).toBe('5rem');
  });

  it('compacts the card and component on phones', async () => {
    const root = await compile();

    expect(declarations(root, '.s-testimonials.container', MOBILE)['padding-inline']).toBe(
      '1rem'
    );

    const head = declarations(root, '.s-testimonials .scroll-carousel__head', MOBILE);
    expect(head['margin-bottom']).toBe('0.75rem');
    expect(head.gap).toBe('0.5rem');

    const title = declarations(
      root,
      '.s-testimonials .scroll-carousel__heading .section-title',
      MOBILE
    );
    expect(title['font-size']).toBe('1.125rem');
    expect(title['line-height']).toBe('1.25');

    const desc = declarations(root, '.s-testimonials__desc', MOBILE);
    expect(desc['font-size']).toBe('0.75rem');
    expect(desc['line-height']).toBe('1rem');

    const card = declarations(root, '.s-testimonials .testimonial-card', MOBILE);
    expect(card.padding).toBe('0.75rem');
    expect(card.gap).toBe('1rem');
    expect(card['min-height']).toBe('0');
    expect(card['border-radius']).toBe('1rem');
  });

  it('scales the card contents down on phones', async () => {
    const root = await compile();
    const card = '.s-testimonials .testimonial-card';

    expect(declarations(root, `${card}__head`, MOBILE).gap).toBe('0.75rem');
    const avatar = declarations(root, `${card}__avatar`, MOBILE);
    expect(avatar.width).toBe('3.5rem');
    expect(avatar.height).toBe('3.5rem');
    expect(declarations(root, `${card}__avatar.is-initial`, MOBILE)['font-size']).toBe(
      '1.125rem'
    );
    expect(declarations(root, `${card}__meta`, MOBILE).gap).toBe('0.25rem');

    const stars = declarations(root, `${card}__stars svg`, MOBILE);
    expect(stars.width).toBe('1rem');
    expect(stars.height).toBe('1rem');

    const name = declarations(root, `${card}__name`, MOBILE);
    expect(name['font-size']).toBe('0.875rem');
    expect(name['line-height']).toBe('1.25rem');

    const text = declarations(root, `${card}__text`, MOBILE);
    expect(text['font-size']).toBe('0.875rem');
    expect(text['line-height']).toBe('1.5rem');
    expect(text['-webkit-line-clamp']).toBe('4');
  });

  it('pulls the phone slider out of the full-bleed edge so cards have a gutter', async () => {
    const root = await compile();

    expect(
      declarations(root, '.s-testimonials .scroll-carousel salla-slider', MOBILE)[
        'margin-inline'
      ]
    ).toBe('0');
    expect(
      declarations(root, '.s-testimonials .scroll-carousel .swiper', MOBILE)['padding-inline']
    ).toBe('0');
  });
});
