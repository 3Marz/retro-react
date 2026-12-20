// @vitest-environment node
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import postcss, { type Root, type Rule } from 'postcss';
import tailwindcss from 'tailwindcss';

const themeRoot = fileURLToPath(new URL('../../', import.meta.url));
const tailwindConfig = createRequire(import.meta.url)(`${themeRoot}tailwind.config.cjs`);

async function compile(): Promise<Root> {
  const { css } = sass.compile(`${themeRoot}app/styles/04-components/store-reviews.scss`);
  const result = await postcss([
    tailwindcss({ ...tailwindConfig, content: [{ raw: '' }] }),
  ]).process(css, { from: undefined });
  return result.root;
}

/** Declarations of a selector, optionally inside a media query. */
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

const CARD = '.s-reviews-container .s-reviews-testimonials-slider .swiper-slide .s-reviews-testimonial';
const INNER = `${CARD} .s-reviews-testimonial__inner`;

describe('global store reviews (SallaReviews) styling', () => {
  it('styles the SDK classes globally, not only the brutal testimonials block', async () => {
    const root = await compile();
    const selectors: string[] = [];
    root.walkRules((rule) => selectors.push(...rule.selectors));

    expect(selectors.some((sel) => sel.startsWith('salla-reviews .s-reviews-container'))).toBe(true);
    expect(selectors.some((sel) => sel.includes('s-reviews-testimonial'))).toBe(true);
    expect(selectors.some((sel) => sel.includes('brutal'))).toBe(false);
    expect(selectors.some((sel) => sel.includes('s-block--'))).toBe(false);
  });

  it('lays the heading, display-all link and arrows in one responsive row above the cards', async () => {
    const root = await compile();
    const container = declarations(root, 'salla-reviews .s-reviews-container');

    expect(container.display).toBe('grid');
    expect(container['grid-template-columns']).toBe('minmax(0, 1fr) auto');
    expect(container['column-gap']).toBe('0.75rem');
    expect(container['row-gap']).toBe('1rem');
    expect(container.overflow).toBe('visible');

    expect(
      declarations(root, 'salla-reviews .s-reviews-container', '(min-width: 768px)')[
        'grid-template-columns'
      ]
    ).toBe('minmax(0, 1fr) auto auto');
    expect(
      declarations(root, 'salla-reviews .s-reviews-container', '(min-width: 1024px)')['row-gap']
    ).toBe('1.5rem');

    // Slider shell is flattened into the grid; phones hide the arrows.
    const title = '.s-reviews-container .s-reviews-testimonials-slider .s-slider-block__title';
    expect(declarations(root, title).display).toBe('none');
    expect(declarations(root, title, '(min-width: 768px)').display).toBe('flex');

    const nav =
      '.s-reviews-container .s-reviews-testimonials-slider .s-slider-block__title-nav';
    expect(declarations(root, nav).position).toBe('static');
    expect(declarations(root, nav).width).toBe('auto');
  });

  it('gives every review the testimonial-card frame, spacing and type scale', async () => {
    const root = await compile();
    const card = declarations(root, CARD);

    expect(card.display).toBe('flex');
    expect(card['flex-direction']).toBe('column');
    expect(card['border-radius']).toBe('1.5rem');
    expect(card['border-width']).toBe('1px');
    expect(card['border-style']).toBe('solid');
    expect(card['border-color']).toBe('var(--base-200)');
    expect(card['background-color']).toBe('var(--base-50)');
    expect(card.padding).toBe('1rem');
    expect(card['min-height']).toBe('20rem');
    expect(card.opacity).toBe('1');
    expect(card['box-shadow']).toBeTruthy();

    expect(declarations(root, CARD, '(min-width: 640px)').padding).toBe('1.5rem');

    const inner = declarations(root, INNER);
    expect(inner.display).toBe('grid');
    expect(inner['grid-template-areas']).toContain('avatar meta');
    expect(inner['grid-template-areas']).toContain('text text');
    expect(inner['align-items']).toBe('start');
    expect(inner['column-gap']).toBe('1rem');
    expect(declarations(root, INNER, '(min-width: 640px)')['column-gap']).toBe('1.5rem');

    const avatar = declarations(root, `${CARD} .s-reviews-testimonial__avatar`);
    expect(avatar['grid-area']).toBe('avatar');
    expect(avatar.width).toBe('5rem');
    expect(avatar.height).toBe('5rem');
    expect(avatar['border-radius']).toBe('9999px');
    expect(avatar.margin).toBe('0');
    expect(
      declarations(root, `${CARD} .s-reviews-testimonial__avatar`, '(min-width: 768px)').width
    ).toBe('6rem');
  });

  it('stacks stars above the name beside the avatar and the body below them', async () => {
    const root = await compile();

    // SDK wrappers are flattened so the body can span under avatar + meta.
    expect(
      declarations(root, `${CARD} .s-reviews-testimonial__text`).display
    ).toBe('contents');

    const meta = declarations(root, `${CARD} .s-reviews-testimonial__name_wrapper`);
    expect(meta['grid-area']).toBe('meta');
    expect(meta['flex-direction']).toBe('column-reverse');
    expect(meta.gap).toBe('0.375rem');
    expect(meta['min-width']).toBe('0');

    const rating = declarations(root, `${CARD} .s-reviews-testimonial__rating`);
    expect(rating.display).toBe('flex');
    expect(rating['min-height']).toBe('0');

    const star =
      `${CARD} .s-reviews-testimonial__rating .s-rating-stars-btn-star`;
    expect(declarations(root, star).padding).toBe('0px');
    expect(declarations(root, star).fill).toBe(
      'color-mix(in srgb, var(--text-color) 20%, transparent)'
    );
    expect(declarations(root, `${star}.s-rating-stars-selected`).fill).toBe('#fbbf24');
    expect(declarations(root, `${star} svg`).width).toBe('1.25rem');
    expect(declarations(root, `${star} svg`, '(min-width: 768px)').width).toBe('1.5rem');

    const name = declarations(root, `${CARD} .s-reviews-testimonial__info h2`);
    expect(name['font-size']).toBe('1rem');
    expect(name['font-weight']).toBe('500');
    expect(name['white-space']).toBe('nowrap');
    expect(name['text-overflow']).toBe('ellipsis');
    expect(name['overflow']).toBe('hidden');

    const text = declarations(root, `${CARD} .s-reviews-testimonial__text p`);
    expect(text['grid-area']).toBe('text');
    expect(text['font-size']).toBe('1rem');
    expect(text['line-height']).toBe('2rem');
    expect(text.margin).toBe('1.5rem 0 0');
    expect(text['-webkit-line-clamp']).toBe('5');
  });

  it('lets Swiper own the slide widths and removes the SDK overlap-prone quote layer', async () => {
    const root = await compile();
    const slide = '.s-reviews-container .s-reviews-testimonials-slider .swiper-slide';

    const slideDecls = declarations(root, slide);
    expect(slideDecls.width).toBeUndefined(); // inline Swiper width must win
    expect(slideDecls.padding).toBe('0');
    expect(slideDecls.overflow).toBe('visible');
    expect(slideDecls.display).toBe('flex');
    expect(slideDecls.height).toBe('auto');

    expect(
      declarations(root, `${CARD} .s-reviews-testimonial__icon`).display
    ).toBe('none');
  });

  it('compacts the cards and header on phones and keeps a 16px screen gutter', async () => {
    const root = await compile();
    const mobile = '(max-width: 767.98px)';

    const container = declarations(root, 'salla-reviews .s-reviews-container', mobile);
    expect(container['padding-inline']).toBe('0.375rem');
    expect(container['column-gap']).toBe('0.5rem');
    expect(container['row-gap']).toBe('0.75rem');

    const header = declarations(root, '.s-reviews-container .s-reviews-header', mobile);
    expect(header['font-size']).toBe('1.125rem');
    expect(header['line-height']).toBe('1.25');
    expect(
      declarations(root, '.s-reviews-container .s-reviews-display-all', mobile)['font-size']
    ).toBe('0.75rem');

    const card = declarations(root, CARD, mobile);
    expect(card.padding).toBe('0.75rem');
    expect(card['min-height']).toBe('0');
    expect(card['border-radius']).toBe('1rem');

    expect(declarations(root, INNER, mobile)['column-gap']).toBe('0.75rem');

    const avatar = declarations(root, `${CARD} .s-reviews-testimonial__avatar`, mobile);
    expect(avatar.width).toBe('3.5rem');
    expect(avatar.height).toBe('3.5rem');

    const starSvg = `${CARD} .s-reviews-testimonial__rating .s-rating-stars-btn-star svg`;
    expect(declarations(root, starSvg, mobile).width).toBe('1rem');
    expect(declarations(root, starSvg, mobile).height).toBe('1rem');

    const name = declarations(root, `${CARD} .s-reviews-testimonial__info h2`, mobile);
    expect(name['font-size']).toBe('0.875rem');
    expect(name['line-height']).toBe('1.25rem');

    const text = declarations(root, `${CARD} .s-reviews-testimonial__text p`, mobile);
    expect(text['font-size']).toBe('0.875rem');
    expect(text['line-height']).toBe('1.5rem');
    expect(text.margin).toBe('1rem 0 0');
    expect(text['-webkit-line-clamp']).toBe('4');
  });
});
