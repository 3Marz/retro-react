import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { ThemeTokens } from '../../../app/components/layout/ThemeTokens';

const theme = vi.hoisted(() => ({ settings: {} as Record<string, unknown> }));
vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({ theme, store: {} }),
}));

afterEach(() => {
  cleanup();
  theme.settings = {};
});

const tokens = (container: HTMLElement) =>
  container.querySelector('style[data-theme-tokens]')?.textContent ?? '';

describe('ThemeTokens base scale', () => {
  it('derives --base-50 the Twig way, so it never collapses onto --base-100', () => {
    theme.settings = { bg_color: '#f6f5f4' };
    const { container } = render(<ThemeTokens />);
    const css = tokens(container);

    // Master's exact derivation for this base (live store): +19 per channel,
    // clamped at white — not the engine helper's mix toward white (#f7f6f5).
    expect(css).toContain('--base-50:#ffffff');
    expect(css).toContain('--base-100:#f6f5f4');
    expect(css).toContain('--base-200:#c9c8c7');
    expect(css).toContain('--base-300:#afaead');
  });

  it('keeps the default base distinct too', () => {
    const { container } = render(<ThemeTokens />);
    const css = tokens(container);

    expect(css).toContain('--base-50:#f9f9f9');
    expect(css).toContain('--base-200:#b9b9b9');
    expect(css).toContain('--base-300:#9f9f9f');
  });
});
