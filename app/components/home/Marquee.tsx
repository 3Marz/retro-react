import { memo } from 'react';
import { blockFlag } from '../../lib/blockValue';

export interface MarqueeData {
  moving_text?: string;
  animation_speed?: number | string;
  top_margin?: boolean;
  default_colors?: boolean;
  bg_color?: string;
  text_color?: string;
  position?: number;
  [key: string]: unknown;
}

export interface MarqueeProps {
  data: MarqueeData;
}

/** Ten copies make the loop seamless while the strip translates by one width. */
const REPEATS = Array.from({ length: 10 }, (_, index) => index);

const DEFAULT_SPEED = 3;

/**
 * `marquee` home block — the Twig theme's scrolling text strip.
 *
 * Uses the theme's `bg-primary` / `text-base-100` when `default_colors` is on
 * (the default), otherwise the merchant's colours. The speed is the animation
 * duration, as in Twig: a larger value moves slower. Pauses on hover.
 * Styling: `04-components/home-blocks.scss` (`.marquee-*`).
 */
export const Marquee = memo(function Marquee({ data }: MarqueeProps) {
  const text = typeof data.moving_text === 'string' ? data.moving_text.trim() : '';
  if (!text) return null;

  const speed = Number(data.animation_speed);
  const duration = Number.isFinite(speed) && speed > 0 ? speed : DEFAULT_SPEED;
  const themed = blockFlag(data.default_colors, true);

  return (
    <div
      className={`marquee-container w-full whitespace-nowrap flex overflow-hidden py-2.5 ${
        themed ? 'bg-primary text-base-100' : ''
      }`}
      style={
        themed ? undefined : { backgroundColor: data.bg_color, color: data.text_color }
      }
    >
      {REPEATS.map((index) => (
        <div
          key={index}
          className="marquee-item text-sm md:text-base px-5"
          style={{ animationDuration: `${duration}s` }}
        >
          {text}
        </div>
      ))}
    </div>
  );
});
