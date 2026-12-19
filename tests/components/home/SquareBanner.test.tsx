import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { SquareBanner } from '../../../app/components/home/SquareBanner';

let themeSettings: Record<string, unknown> = {};
vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({ store: { name: 'Acme' }, theme: { settings: themeSettings } }),
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({
    to,
    children,
    ...rest
  }: { to: string; children?: React.ReactNode } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}));

const banners = [{ image: '/banner.jpg', url: '/offers', title: 'Offers' }];

function backgroundSizeOf(container: HTMLElement): string | undefined {
  return (container.querySelector('a') as HTMLElement | null)?.style.backgroundSize;
}

afterEach(() => {
  themeSettings = {};
});

describe('SquareBanner', () => {
  it('defaults to cover when squar_photo_bg_image_size is unset', () => {
    const { container } = render(<SquareBanner data={{ banners }} />);
    expect(backgroundSizeOf(container)).toBe('cover');
  });

  it('uses contain when selected', () => {
    themeSettings = { squar_photo_bg_image_size: 'contain' };
    const { container } = render(<SquareBanner data={{ banners }} />);
    expect(backgroundSizeOf(container)).toBe('contain');
  });

  it('uses cover when selected', () => {
    themeSettings = { squar_photo_bg_image_size: 'cover' };
    const { container } = render(<SquareBanner data={{ banners }} />);
    expect(backgroundSizeOf(container)).toBe('cover');
  });
});
