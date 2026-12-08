import type { JSX } from 'react';
import type { GifCropRect } from '../../../../main/gif-studio/types';
import { useCropPointer } from '../../hook/useCropPointer';
import { RESIZE_HANDLES, type ResizeHandle, type Size } from '../../lib/region-crop';

const HANDLES = Object.keys(RESIZE_HANDLES) as ResizeHandle[];

type Props = {
  region: GifCropRect;
  bounds: Size;
  scale: number;
};

type BoxStyle = { left: number; top: number; width: number; height: number };

function boxStyle({ region, scale }: Props): BoxStyle {
  return {
    left: region.x * scale,
    top: region.y * scale,
    width: region.width * scale,
    height: region.height * scale,
  };
}

export function CropPreview(props: Props): JSX.Element {
  return (
    <div className="crop-overlay crop-overlay--readonly" aria-hidden="true">
      <div className="crop-overlay__box" style={boxStyle(props)} />
    </div>
  );
}

export function CropOverlay(props: Props & { onChange: (rect: GifCropRect) => void }): JSX.Element {
  const handlers = useCropPointer(props);
  return (
    <div className="crop-overlay" {...handlers}>
      <div className="crop-overlay__box" data-crop="move" style={boxStyle(props)}>
        {HANDLES.map((h) => (
          <span key={h} className={`crop-overlay__handle crop-overlay__handle--${h}`} data-crop={h} />
        ))}
      </div>
    </div>
  );
}
