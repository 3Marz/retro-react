import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { DiscountProductCard } from '../../../app/components/home/DiscountProductCard';

const openQuickView = vi.fn();

vi.mock('../../../app/lib/quickView', () => ({ openQuickView: (id: unknown) => openQuickView(id) }));

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({
    t: (_key: string, fallback?: string) => fallback ?? _key,
  }),
}));

vi.mock('@salla.sa/twilight-theme-engine/api/client', () => ({
  getActiveCurrency: (currency?: string) => currency ?? 'SAR',
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children, className }: { to: string; children?: unknown; className?: string }) => (
    <a href={to} className={className}>
      {children as never}
    </a>
  ),
  Image: ({ src, alt }: { src?: string; alt?: string }) => <img src={src} alt={alt} />,
  CurrencySymbol: () => <span>SAR</span>,
}));

vi.mock('@salla.sa/twilight-components-react/add-product-button', () => ({
  SallaAddProductButton: ({ children }: { children?: unknown }) => (
    <div data-testid="add-to-cart">{children as never}</div>
  ),
}));

vi.mock('@salla.sa/twilight-components-react/button', () => ({
  SallaButton: ({
    children,
    onClick,
    ariaLabel,
    className,
  }: {
    children?: unknown;
    onClick?: () => void;
    ariaLabel?: string;
    className?: string;
  }) => (
    <button type="button" aria-label={ariaLabel} className={className} onClick={onClick}>
      {children as never}
    </button>
  ),
}));

vi.mock('@salla.sa/twilight-components-react/count-down', () => ({
  SallaCountDown: ({ date }: { date?: string }) => (
    <div data-testid="countdown" data-date={date} />
  ),
}));

const product = {
  id: 1396143412,
  name: 'مجموعة ريترو المتكاملة',
  url: '/product',
  type: 'product',
  status: 'sale',
  is_on_sale: true,
  price: 249,
  sale_price: 249,
  regular_price: 299,
  currency: 'SAR',
  image: { url: 'offer.jpg' },
  discount_ends: '2026-12-01',
} as unknown as Product;

describe('DiscountProductCard', () => {
  it('renders master’s offer card: photo, name, both prices, countdown and actions', () => {
    const { container, getByTestId, getByLabelText } = render(
      <DiscountProductCard product={product} offerTitle="خصومات الجمعة السوداء" />
    );

    expect(container.querySelector('.discount-product-card__image img')?.getAttribute('src')).toBe(
      'offer.jpg'
    );
    expect(container.querySelector('.discount-product-card__name')?.textContent).toBe(
      'مجموعة ريترو المتكاملة'
    );
    expect(container.querySelector('.discount-product-card__price')?.textContent).toContain('249');
    expect(container.querySelector('.discount-product-card__price')?.textContent).toContain('299');
    expect(getByTestId('countdown').getAttribute('data-date')).toBe('2026-12-01');
    expect(getByTestId('add-to-cart').textContent).toContain('Add to Cart');
    expect(getByLabelText('Quick view')).toBeTruthy();
  });

  it('opens quick view with the product id', () => {
    const { getByLabelText } = render(<DiscountProductCard product={product} />);
    fireEvent.click(getByLabelText('Quick view'));
    expect(openQuickView).toHaveBeenCalledWith(product.id);
  });

  it('shows the offer title inside the panel on desktop only', () => {
    const { container } = render(
      <DiscountProductCard product={product} offerTitle="خصومات الجمعة السوداء" />
    );
    const title = container.querySelector('.discount-product-card__body h2');

    expect(title?.textContent).toBe('خصومات الجمعة السوداء');
    expect(title?.className).toContain('hidden');
    expect(title?.className).toContain('md:block');
  });

  it('leaves the offer photo ratio to the theme setting', () => {
    const { container } = render(<DiscountProductCard product={product} />);
    const image = container.querySelector('.discount-product-card__image') as HTMLElement;

    // Height follows the panel; the ratio (and so the width) comes from CSS.
    expect(image.className).toContain('md:h-96');
    expect(image.className).not.toContain('aspect-square');
    expect(image.className).not.toContain('md:w-96');
  });

  it('reads the detail endpoint’s Unix-seconds discount end for the countdown', () => {
    const numericEnd = { ...product, discount_ends: 1883768400 } as unknown as Product;
    const { getByTestId } = render(<DiscountProductCard product={numericEnd} />);

    // 1883768400 = 2029-09-11 00:00:00 KSA (UTC+3).
    expect(getByTestId('countdown').getAttribute('data-date')).toBe('2029-09-11 00:00:00');
  });
});
