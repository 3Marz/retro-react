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

  const baseColor = color(base);
  const headerColor = color(headerBg);

  const css = [
    `--base:${base}`,
    `--base-50:${baseColor.lighten(0.075)}`,
    `--base-100:${base}`,
    `--base-200:${baseColor.darken(0.18)}`,
    `--base-300:${baseColor.darken(0.28)}`,
    `--text-color:${text}`,
    `--product-card-border-color:${cardBorder}`,
    `--header-bg-color:${headerBg}`,
    `--header-bg-color-dark:${headerColor.darken(0.15)}`,
  ].join(';');

  return <style data-theme-tokens dangerouslySetInnerHTML={{ __html: `:root{${css}}` }} />;
}
