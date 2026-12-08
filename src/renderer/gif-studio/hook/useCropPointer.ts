import { useRef, type PointerEvent as ReactPointerEvent } from 'react';
import type { GifCropRect } from '../../../main/gif-studio/types';
import {
  dragRegion,
  isResizeHandle,
  isUsableRegion,
  regionFromPoints,
  type ResizeHandle,
  type Size,
} from '../lib/region-crop';

type Point = { x: number; y: number };

type CropGrab = ResizeHandle | 'move' | 'draw';

type Drag = { start: Point; origin: GifCropRect; handle: CropGrab };

type Handlers = {
  onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (e: ReactPointerEvent<HTMLDivElement>) => void;
};

function grabbed(target: EventTarget): CropGrab {
  if (!(target instanceof HTMLElement)) return 'draw';
  const role = target.dataset.crop;
  if (role === 'move') return 'move';
  if (role !== undefined && isResizeHandle(role)) return role;
  return 'draw';
}

export function useCropPointer(view: {
  region: GifCropRect;
  bounds: Size;
  scale: number;
  onChange: (rect: GifCropRect) => void;
}): Handlers {
  const { region, bounds, scale, onChange } = view;
  const dragRef = useRef<Drag | null>(null);

  const toSource = (e: ReactPointerEvent<HTMLDivElement>): Point => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - box.left) / scale, y: (e.clientY - box.top) / scale };
  };

  const finish = (e: ReactPointerEvent<HTMLDivElement>, keep: boolean): void => {
    const drag = dragRef.current;
    if (drag === null) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const drewUnusable = drag.handle === 'draw' && !isUsableRegion(region);
    if (!keep || drewUnusable) onChange(drag.origin);
  };

  return {
    onPointerDown: (e): void => {
      if (e.button !== 0 || scale <= 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = { start: toSource(e), origin: region, handle: grabbed(e.target) };
    },
    onPointerMove: (e): void => {
      const drag = dragRef.current;
      if (drag === null) return;
      const pt = toSource(e);
      if (drag.handle === 'draw') {
        onChange(regionFromPoints(drag.start, pt, bounds));
        return;
      }
      const delta = { x: pt.x - drag.start.x, y: pt.y - drag.start.y };
      onChange(dragRegion({ origin: drag.origin, handle: drag.handle, bounds }, delta));
    },
    onPointerUp: (e): void => finish(e, true),
    onPointerCancel: (e): void => finish(e, false),
  };
}
