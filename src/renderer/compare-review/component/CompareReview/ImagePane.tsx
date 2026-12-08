import type { JSX } from 'react';
import type { ReviewImages } from '../../lib/review-store';
import { frameStyle } from '../../lib/frame-style';
import type { Side } from '../../types/review';

type ImagePaneProps = {
  images: ReviewImages;
  side: Side;
  label: string;
  diff: boolean;
};

function DiffOverlay({ images }: { images: ReviewImages }): JSX.Element {
  return (
    <>
      <img className="review-frame__mask" src={images.maskUrl} alt="" draggable={false} />
      <svg
        className="review-frame__boxes"
        viewBox={`0 0 ${images.width} ${images.height}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {images.boxes.map((box) => (
          <rect
            key={`${box.x},${box.y},${box.w},${box.h}`}
            x={box.x}
            y={box.y}
            width={box.w}
            height={box.h}
          />
        ))}
      </svg>
    </>
  );
}

export function ImagePane({ images, side, label, diff }: ImagePaneProps): JSX.Element {
  const src = side === 'before' ? images.beforeUrl : images.afterUrl;
  return (
    <div className="review-pane">
      <figure className="review-pane__group">
        <figcaption className={`review-pane__label review-pane__label--${side}`}>
          {label}
        </figcaption>
        <div
          className={diff ? 'review-frame review-frame--diff' : 'review-frame'}
          style={frameStyle(images)}
        >
          <img className="review-frame__image" src={src} alt={label} draggable={false} />
          {diff ? <DiffOverlay images={images} /> : null}
        </div>
      </figure>
    </div>
  );
}
