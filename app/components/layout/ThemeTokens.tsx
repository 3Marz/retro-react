import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { color } from '@salla.sa/twilight-theme-engine/utils';
import { settingString } from '../../lib/settingValue';

/**
 * Fallbacks mirror `01-settings/global.scss`, which also declares them so the
 * first paint is never missing a token. The Twig theme's defaults.
 */
const DEFAULTS = {
  base: '#e6e6e6',
  text: '#000000',
  cardBorder: '#000000',
  headerBg: '#000000',
} as const;

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Expand `#abc` to `#aabbcc`; the engine's color helper reads six digits. */
function normalizeHex(value: string | undefined): string | undefined {
  if (!value || !HEX.test(value)) return undefined;
  if (value.length === 4) {
    const [, r, g, b] = value;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return value;
}

/**
 * Twig's `theme.color.lighter()/darker()` shift every RGB channel by
 * `amount × 255` (truncated), clamped — unlike the engine color helper, which
 * mixes toward white/black and so barely moves a near-white base: on
 * `#f6f5f4` its `lighten(0.075)` yields `#f7f6f5`, one step from `--base-100`,
 * where Twig yields `#ffffff`. The `--base*` scale follows Twig exactly.
 */
function shiftBrightness(hex: string, amount: number): string {
  const delta = Math.trunc(amount * 255);
  const channel = (start: number) =>
    Math.max(0, Math.min(255, parseInt(hex.slice(start, start + 2), 16) + delta))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

/**
 * Server-rendered design tokens for the ported Twig theme.
 *
 * The engine only injects its own variables (`--color-primary*`, the font, …).
 * These come from `twilight.json` and must be in the first paint, so the
 * `<style>` is rendered inside the layout during SSR — not added from an
 * effect. Values are re-derived on every render, which also covers the dev
 * settings editor and the theme preview.
 *
 * `bg_color` drives the whole `--base*` scale (as `master.twig` did), the
 * header color gets its darkened variant, and the rest map one-to-one.
 */
export function ThemeTokens() {
  const { theme } = useTwilight();
  const values = (theme?.settings ?? {}) as Record<string, unknown>;

  const base = normalizeHex(settingString(values.bg_color)) ?? DEFAULTS.base;
  const text = normalizeHex(settingString(values.text_color)) ?? DEFAULTS.text;
  const cardBorder = normalizeHex(settingString(values.card_border_color)) ?? DEFAULTS.cardBorder;
  const headerBg = normalizeHex(settingString(values.header_bg_color)) ?? DEFAULTS.headerBg;

  const headerColor = color(headerBg);

  const css = [
    `--base:${base}`,
    `--base-50:${shiftBrightness(base, 0.075)}`,
    `--base-100:${base}`,
    `--base-200:${shiftBrightness(base, -0.18)}`,
    `--base-300:${shiftBrightness(base, -0.28)}`,
    `--text-color:${text}`,
    `--product-card-border-color:${cardBorder}`,
    `--header-bg-color:${headerBg}`,
    `--header-bg-color-dark:${headerColor.darken(0.15)}`,
  ].join(';');

  return <style data-theme-tokens dangerouslySetInnerHTML={{ __html: `:root{${css}}` }} />;
}
