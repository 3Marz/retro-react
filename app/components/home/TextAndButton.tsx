import { memo } from 'react';
import { SallaButton } from '@salla.sa/twilight-components-react/button';
import { blockFlag, scalar } from '../../lib/blockValue';

export interface TextAndButtonData {
  title?: string;
  text?: string;
  button_title?: string;
  url?: unknown;
  doted_bg?: boolean;
  position?: number;
  [key: string]: unknown;
}

export interface TextAndButtonProps {
  data: TextAndButtonData;
}

/**
 * `text_and_button` home block — a centered message with an optional CTA.
 *
 * `doted_bg` (default on) paints the band with `bg-primary` and flips the text
 * to `text-base-100`, exactly as the Twig block did.
 */
export const TextAndButton = memo(function TextAndButton({ data }: TextAndButtonProps) {
  const { title, text, button_title: buttonTitle } = data;
  const url = scalar(data.url);
  const hasBackground = blockFlag(data.doted_bg, true);

  return (
    <div
      className={`w-full p-8 flex justify-center items-center ${hasBackground ? 'bg-primary' : ''}`}
    >
      <div
        className={`rounded-neo md:max-w-1/2 text-center gap-3 md:gap-5 flex flex-col items-center ${
          hasBackground ? 'text-base-100' : ''
        }`}
      >
        {title && <h2 className="font-bold text-lg md:text-xl lg:text-2xl">{title}</h2>}

        {text && <p className="opacity-85 lg:text-lg">{text}</p>}

        {buttonTitle && url && (
          <SallaButton href={url} color={hasBackground ? 'light' : 'primary'}>
            {buttonTitle}
          </SallaButton>
        )}
      </div>
    </div>
  );
});
