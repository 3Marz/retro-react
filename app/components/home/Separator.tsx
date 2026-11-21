import { memo, type CSSProperties } from 'react';
import { blockFlag } from '../../lib/blockValue';

export interface SeparatorData {
  theme_colors?: boolean;
  border_color?: string;
  border_style?: string;
  border_width?: number | string;
  position?: number;
  [key: string]: unknown;
}

export interface SeparatorProps {
  data: SeparatorData;
}

const DEFAULT_WIDTH = 2;
const STYLES = new Set<CSSProperties['borderTopStyle']>([
  'solid',
  'dashed',
  'dotted',
  'double',
  'groove',
  'ridge',
]);

/**
 * `separator` home block — a horizontal rule the merchant styles.
 *
 * `theme_colors` (default on) uses the theme's `--base-300`, as in Twig;
 * otherwise the merchant's colour, style and width.
 */
export const Separator = memo(function Separator({ data }: SeparatorProps) {
  const width = Number(data.border_width);
  const style: CSSProperties['borderTopStyle'] =
    typeof data.border_style === 'string' &&
    STYLES.has(data.border_style as CSSProperties['borderTopStyle'])
      ? (data.border_style as CSSProperties['borderTopStyle'])
      : 'solid';

  return (
    <div
      role="separator"
      style={{
        borderTopWidth: `${Number.isFinite(width) && width > 0 ? width : DEFAULT_WIDTH}px`,
        borderTopStyle: style,
        borderTopColor:
          blockFlag(data.theme_colors, true) ? 'var(--base-300)' : data.border_color || 'currentColor',
      }}
    />
  );
});
