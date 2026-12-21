import type { ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor, fireEvent } from '@testing-library/react';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { QuickViewModal } from '../../../app/components/product/QuickViewModal';

const state = vi.hoisted(() => ({
  product: null as Product | null,
  store: { settings: { buy_now: true } } as Record<string, unknown>,
  theme: { settings: {} } as Record<string, unknown>,
  addButtonProps: null as Record<string, unknown> | null,
  find: vi.fn(),
}));

vi.mock('@salla.sa/twilight-theme-engine/api/product', () => ({
  product: { find: state.find },
}));

vi.mock('@salla.sa/twilight-theme-engine/api/client', () => ({
  getActiveCurrency: (currency?: string) => currency ?? 'SAR',
}));

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({
    t: (_key: string, fallback?: string) => fallback ?? _key,
  }),
}));

vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({ theme: state.theme, store: state.store }),
}));

vi.mock('@salla.sa/twilight-theme-engine/hooks/useWishlist', () => ({
  useWishlist: () => ({ has: () => false, toggle: vi.fn() }),
}));

vi.mock('@salla.sa/twilight-theme-engine/modal', () => ({
  Modal: ({ children }: { children?: ReactNode }) => (
    <div role="dialog" className="quick-view-modal">
      {children}
    </div>
  ),
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children, className }: { to: string; children?: ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
  Image: ({ src, alt }: { src?: string; alt?: string }) => <img src={src} alt={alt} />,
  CurrencySymbol: () => <span>SAR</span>,
}));

vi.mock('@salla.sa/twilight-components-react/add-product-button', () => ({
  SallaAddProductButton: (props: Record<string, unknown>) => {
    state.addButtonProps = props;
    return (
      <salla-add-product-button className={String(props.className ?? '')}>
        <salla-button />
        {props.children as ReactNode}
      </salla-add-product-button>
    );
  },
}));

vi.mock('@salla.sa/twilight-components-react/installment', () => ({
  SallaInstallment: () => null,
}));

vi.mock('@salla.sa/twilight-components-react/product-options', () => ({
  SallaProductOptionsCore: () => null,
}));

vi.mock('@salla.sa/twilight-components-react/social-share', () => ({
  SallaSocialShare: () => null,
}));

const makeProduct = (overrides: Partial<Product> = {}): Product =>
  ({
    id: 266863684,
    name: 'Product',
    url: '/product',
    price: 500,
    regular_price: 500,
    sale_price: 0,
    is_on_sale: false,
    status: 'sale',
    type: 'product',
    ...overrides,
  }) as Product;

beforeEach(() => {
  state.product = makeProduct();
  state.store = { settings: { buy_now: true } };
  state.theme = { settings: {} };
  state.addButtonProps = null;
  state.find.mockReset();
  state.find.mockImplementation(async () => state.product);
});

afterEach(() => {
  delete (window as unknown as { salla?: unknown }).salla;
});

async function renderReady(product: Product = makeProduct()) {
  state.product = product;
  const utils = render(<QuickViewModal productId={product.id} onClose={() => {}} />);
  await waitFor(() =>
    expect(utils.container.querySelector('.quick-view__add')).toBeTruthy()
  );
  return utils;
}

describe('QuickViewModal quick buy', () => {
  it('enables buy now when the product allows it', async () => {
    await renderReady(makeProduct({ can_quick_buy: true }));
    expect(state.addButtonProps?.quickBuy).toBe(true);
  });

  it("falls back to the store's buy_now setting when the product omits it", async () => {
    await renderReady(makeProduct());
    expect(state.addButtonProps?.quickBuy).toBe(true);
  });

  it('keeps quick buy off when the store disables it and the product omits it', async () => {
    state.store = { settings: { buy_now: false } };
    await renderReady(makeProduct());
    expect(state.addButtonProps && 'quickBuy' in state.addButtonProps).toBe(false);
  });

  it('honours an explicit can_quick_buy=false even when the store allows buy now', async () => {
    await renderReady(makeProduct({ can_quick_buy: false }));
    expect(state.addButtonProps && 'quickBuy' in state.addButtonProps).toBe(false);
  });

  it('forwards the base-currency amount and shipping requirement to the widget', async () => {
    await renderReady(
      makeProduct({
        can_quick_buy: true,
        is_require_shipping: true,
        base_currency_price: { amount: 123.5 } as Product['base_currency_price'],
      })
    );
    expect(state.addButtonProps?.amount).toBe(123.5);
    expect(state.addButtonProps?.requiredShipping).toBe(true);
  });

  it('lets buy-now clicks reach the widget without submitting the cart form', async () => {
    const onSubmit = vi.fn();
    (window as unknown as { salla: unknown }).salla = { form: { onSubmit } };
    const { container } = await renderReady();
    const form = container.querySelector('form')!;

    const widget = document.createElement('salla-mini-checkout-widget');
    form.appendChild(widget);
    fireEvent.click(widget);
    fireEvent.submit(form);

    expect(onSubmit).not.toHaveBeenCalled();

    // The guard clears when the click's task ends, so a later add-to-cart press
    // still submits normally.
    await new Promise((resolve) => setTimeout(resolve, 0));
    fireEvent.submit(form);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toBe('cart.addItem');
  });

  it('keeps the add-to-cart submit working after a normal button click', async () => {
    const onSubmit = vi.fn();
    (window as unknown as { salla: unknown }).salla = { form: { onSubmit } };
    const { container } = await renderReady();
    const form = container.querySelector('form')!;

    fireEvent.click(container.querySelector('salla-add-product-button salla-button')!);
    fireEvent.submit(form);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toBe('cart.addItem');
  });
});
