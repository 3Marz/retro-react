import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { OffersProducts } from '../../../app/components/home/OffersProducts';

vi.mock('@salla.sa/twilight-components-react', () => ({
  ProductsListSkeleton: () => <div data-testid="skeleton" />,
}));

vi.mock('@salla.sa/twilight-components-react/slider', () => ({
  SallaSlider: ({
    children,
    id,
    type,
    centered,
    showControls,
  }: {
    children?: unknown;
    id?: string;
    type?: string;
    centered?: boolean;
    showControls?: boolean;
  }) => (
    <div
      data-testid="salla-slider"
      id={id}
      data-type={type}
      data-centered={String(!!centered)}
      data-controls={String(!!showControls)}
    >
      {children as never}
    </div>
  ),
}));

vi.mock('../../../app/components/home/DiscountProductCard', () => ({
  DiscountProductCard: ({ product }: { product: { name: string } }) => (
    <div data-testid="offer-card">{product.name}</div>
  ),
}));

vi.mock('@salla.sa/twilight-theme-engine/api/product', () => ({
  product: {
    queries: {
      detail: (id: string) => ({
        queryKey: ['product', 'detail', id],
        queryFn: async () => ({ id: Number(id), name: `Product ${id}` }),
      }),
    },
  },
}));

function renderOffers() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <OffersProducts data={{ offers: [{ title: 'Black Friday', product: [101] }], position: 2 }} />
    </QueryClientProvider>
  );
}

describe('OffersProducts', () => {
  it('renders the offers in the SDK SallaSlider, fullwidth and centred', async () => {
    const { container } = renderOffers();
    await waitFor(() => expect(screen.getByTestId('offer-card')).toBeTruthy());

    const slider = screen.getByTestId('salla-slider');
    expect(slider.id).toBe('offers-products-slider-2');
    expect(slider.getAttribute('data-type')).toBe('fullwidth');
    expect(slider.getAttribute('data-centered')).toBe('true');
    expect(slider.getAttribute('data-controls')).toBe('true');

    const slide = container.querySelector('.offers-products__slide');
    expect(slide?.classList.contains('swiper-slide')).toBe(true);
    expect(slide?.className).toContain('w-[80%]');
    expect(slide?.textContent).toContain('Black Friday');
  });
});
