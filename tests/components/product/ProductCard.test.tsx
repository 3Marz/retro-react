import type { ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, waitFor, cleanup } from '@testing-library/react';
import { ProductCard } from '../../../app/components/product/ProductCard';
import { PRODUCT_IMAGE_PLACEHOLDER } from '../../../app/lib/productImage';
import { QUICK_VIEW_EVENT, type QuickViewDetail } from '../../../app/lib/quickView';

// Mirrors the engine's markup: a card root, the image-corner wishlist, and the
// footer (add-to-cart + its own wishlist on horizontal/full-image cards).
vi.mock('@salla.sa/twilight-theme-engine/product', () => ({
  ProductCard: ({
    product,
    layout = 'vertical',
  }: {
    product: { id: number | string; name: string; image?: { url?: string } };
    layout?: string;
  }) => (
    <div
      className={`s-product-card ${layout === 'horizontal' ? 's-product-card-horizontal' : 's-product-card-vertical'}`}
      data-testid="engine-card"
      data-image={product.image?.url}
    >
      <div className="s-product-card-image">
        <button type="button" className="s-product-card-wishlist-btn" aria-label="engine image wishlist" />
      </div>
      <div className="s-product-card-content-main">
        <h3>{product.name}</h3>
      </div>
      <div className="s-product-card-content-footer" data-testid="footer">
        <salla-add-product-button fill="outline" />
        <button type="button" className="s-product-card-wishlist-btn" aria-label="engine footer wishlist" />
      </div>
    </div>
  ),
}));

// The real wrapper is a custom element; the test only needs its click surface.
vi.mock('@salla.sa/twilight-components-react/button', () => ({
  SallaButton: ({
    children,
    ariaLabel,
    onClick,
    className,
  }: {
    children?: ReactNode;
    ariaLabel?: string;
    onClick?: () => void;
    className?: string;
  }) => (
    <button type="button" className={className} aria-label={ariaLabel} onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fallback?: string) => fallback ?? _k }),
}));

const product = { id: 42, name: 'Test product' } as never;

beforeEach(() => {
  cleanup();
});

describe('ProductCard', () => {
  it('shows the placeholder, whole, for a product with no photo', () => {
    const { getByTestId } = render(<ProductCard product={product} />);
    const card = getByTestId('engine-card');
    expect(card.getAttribute('data-image')).toBe(PRODUCT_IMAGE_PLACEHOLDER);
    expect(card.parentElement?.hasAttribute('data-image-placeholder')).toBe(true);
  });

  it('leaves a product with a photo as it is', () => {
    const photo = { id: 1, name: 'Photo', image: { url: 'https://example.com/a.jpg' } } as never;
    const { getByTestId } = render(<ProductCard product={photo} />);
    const card = getByTestId('engine-card');
    expect(card.getAttribute('data-image')).toBe('https://example.com/a.jpg');
    expect(card.parentElement?.hasAttribute('data-image-placeholder')).toBe(false);
  });

  it("hides the engine's wishlist controls (master's card has none)", async () => {
    const { getByLabelText } = render(<ProductCard product={product} />);

    await waitFor(() => expect(getByLabelText('engine image wishlist').style.display).toBe('none'));
    expect(getByLabelText('engine footer wishlist').style.display).toBe('none');
  });

  it('portals a quick-view eye into the card footer', async () => {
    const { getByTestId } = render(<ProductCard product={product} />);

    await waitFor(() =>
      expect(getByTestId('footer').querySelector('[aria-label="Quick view"]')).toBeTruthy()
    );
  });

  it('opens quick view with the product id through the shared event', async () => {
    const seen: Array<number | string> = [];
    const onOpen = (event: Event) => {
      seen.push((event as CustomEvent<QuickViewDetail>).detail.productId);
    };
    window.addEventListener(QUICK_VIEW_EVENT, onOpen);

    const { getByTestId } = render(<ProductCard product={product} />);
    await waitFor(() =>
      expect(getByTestId('footer').querySelector('[aria-label="Quick view"]')).toBeTruthy()
    );
    getByTestId('footer').querySelector<HTMLButtonElement>('[aria-label="Quick view"]')!.click();

    expect(seen).toEqual([42]);
    window.removeEventListener(QUICK_VIEW_EVENT, onOpen);
  });

  it('passes a list id through unchanged — the modal accepts string ids', async () => {
    const seen: Array<number | string> = [];
    const onOpen = (event: Event) => {
      seen.push((event as CustomEvent<QuickViewDetail>).detail.productId);
    };
    window.addEventListener(QUICK_VIEW_EVENT, onOpen);

    const listed = { id: '42', name: 'Listed' } as never;
    const { getByTestId } = render(<ProductCard product={listed} />);
    await waitFor(() =>
      expect(getByTestId('footer').querySelector('[aria-label="Quick view"]')).toBeTruthy()
    );
    getByTestId('footer').querySelector<HTMLButtonElement>('[aria-label="Quick view"]')!.click();

    expect(seen).toEqual(['42']);
    window.removeEventListener(QUICK_VIEW_EVENT, onOpen);
  });

  it('unmounts cleanly — no DOM-reparenting removeChild errors', async () => {
    const { getByTestId, unmount } = render(<ProductCard product={product} />);
    await waitFor(() =>
      expect(getByTestId('footer').querySelector('[aria-label="Quick view"]')).toBeTruthy()
    );

    expect(() => unmount()).not.toThrow();
  });

  it('keeps the promotion badge on the card shell for vertical cards', async () => {
    const promo = { id: 43, name: 'Promo', promotion_title: '20% off' } as never;
    const { getByTestId } = render(<ProductCard product={promo} />);
    const card = getByTestId('engine-card');

    await waitFor(() =>
      expect(card.querySelector(':scope > .product-card-promotion')?.textContent).toBe('20% off')
    );
    expect(card.querySelector('.s-product-card-image .product-card-promotion')).toBeNull();
  });

  it('anchors the promotion badge to the image tile on horizontal cards', async () => {
    const promo = { id: 43, name: 'Promo', promotion_title: '20% off' } as never;
    const { getByTestId } = render(<ProductCard product={promo} layout="horizontal" />);
    const card = getByTestId('engine-card');
    const image = card.querySelector('.s-product-card-image')!;

    await waitFor(() =>
      expect(image.querySelector(':scope > .product-card-promotion')?.textContent).toBe('20% off')
    );
    expect(card.querySelector(':scope > .product-card-promotion')).toBeNull();
  });

  it('moves the promotion badge onto the image when the layout switches to horizontal', async () => {
    const promo = { id: 43, name: 'Promo', promotion_title: '20% off' } as never;
    const { getByTestId, rerender } = render(<ProductCard product={promo} layout="vertical" />);
    const card = getByTestId('engine-card');
    await waitFor(() =>
      expect(card.querySelector(':scope > .product-card-promotion')).toBeTruthy()
    );

    rerender(<ProductCard product={promo} layout="horizontal" />);
    const image = card.querySelector('.s-product-card-image')!;
    await waitFor(() =>
      expect(image.querySelector(':scope > .product-card-promotion')?.textContent).toBe('20% off')
    );
    expect(card.querySelector(':scope > .product-card-promotion')).toBeNull();
  });

  it('keeps the quick-view button when the engine layout changes', async () => {
    const { getByTestId, rerender } = render(<ProductCard product={product} layout="vertical" />);
    await waitFor(() =>
      expect(getByTestId('footer').querySelector('[aria-label="Quick view"]')).toBeTruthy()
    );

    expect(() => rerender(<ProductCard product={product} layout="horizontal" />)).not.toThrow();
    await waitFor(() =>
      expect(getByTestId('footer').querySelector('[aria-label="Quick view"]')).toBeTruthy()
    );
  });
});
