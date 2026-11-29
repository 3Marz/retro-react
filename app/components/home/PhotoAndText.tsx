import { memo } from 'react';
import { SallaButton } from '@salla.sa/twilight-components-react/button';
import { scalar } from '../../lib/blockValue';

export interface PhotoAndTextData {
  pic_dir?: unknown;
  main_title?: string;
  sub_text?: string;
  image?: string;
  link_title?: string;
  link_url?: unknown;
  position?: number;
  [key: string]: unknown;
}

export interface PhotoAndTextProps {
  data: PhotoAndTextData;
}

/**
 * `photo-and-text` home block — an image beside a title, text and CTA.
 *
 * `pic_dir` is physical (`right` keeps the image first in LTR), exactly as the
 * Twig block: `right` → `sm:flex-row`, `left` → `sm:flex-row-reverse`.
 */
export const PhotoAndText = memo(function PhotoAndText({ data }: PhotoAndTextProps) {
  const { main_title: title, sub_text: text, image, link_title: linkTitle } = data;
  const linkUrl = scalar(data.link_url);
  const imageFirst = scalar(data.pic_dir) !== 'left';

  if (!image && !title && !text) return null;

  return (
    <div className="container">
      <div
        className={`flex flex-col ${
          imageFirst ? 'sm:flex-row' : 'sm:flex-row-reverse'
        } rounded-3xl overflow-hidden sm:max-h-[80dvh] bg-base-50 border border-base-200 shadow-md`}
      >
        {image && (
          /* From `sm` up the two sides split the row. An image's automatic flex
             minimum is its intrinsic width, so without `min-w-0` it refused to
             shrink under half the row and pushed the text column out of the
             clipped card. */
          <img
            className="w-full max-h-[50dvh] shrink-0 object-cover sm:h-auto sm:max-h-none sm:w-1/2 sm:min-w-0"
            src={image}
            alt={title || ''}
            loading="lazy"
            decoding="async"
          />
        )}

        <div className="w-full p-8 md:p-14 flex flex-col gap-6 lg:gap-8 justify-center sm:w-1/2 sm:min-w-0">
          {title && <h2 className="text-xl md:text-2xl lg:text-3xl">{title}</h2>}
          {text && <p className="text-sm md:text-base lg:text-lg">{text}</p>}
          {linkTitle && linkUrl && <SallaButton href={linkUrl}>{linkTitle}</SallaButton>}
        </div>
      </div>
    </div>
  );
});
