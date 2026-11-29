import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { PhotoAndText } from '../../../app/components/home/PhotoAndText';

describe('PhotoAndText', () => {
  const data = {
    image: 'photo.jpg',
    main_title: 'Title',
    sub_text: 'Text',
    link_title: 'Go',
    link_url: '/go',
  };

  it('splits the row into equal halves from `sm` up', () => {
    const { container } = render(<PhotoAndText data={data} />);
    const image = container.querySelector('img') as HTMLImageElement;
    const text = image.nextElementSibling as HTMLElement;

    // The image's automatic flex minimum is its intrinsic width; without
    // `min-w-0` it overflows its half and the text column is clipped away.
    expect(image.className).toContain('sm:w-1/2');
    expect(image.className).toContain('sm:min-w-0');
    expect(text.className).toContain('sm:w-1/2');
    expect(text.className).toContain('sm:min-w-0');
  });

  it('reverses the sides for `pic_dir=left`', () => {
    const { container } = render(<PhotoAndText data={{ ...data, pic_dir: 'left' }} />);
    const row = container.firstElementChild?.firstElementChild;

    expect(row?.className).toContain('sm:flex-row-reverse');
  });

  it('renders the CTA, linked to the block url', () => {
    const { container } = render(<PhotoAndText data={data} />);

    expect(container.querySelector('a[href="/go"]')).toBeTruthy();
  });

  it('renders nothing when the block is empty', () => {
    const { container } = render(<PhotoAndText data={{}} />);

    expect(container.firstChild).toBeNull();
  });
});
