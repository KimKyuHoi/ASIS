import { useState } from 'react';
import type { GifCropRect } from '../../../main/gif-studio/types';
import {
  CROP_MIN,
  fullRegion,
  isFullRegion,
  sourceSize,
  type Size,
} from '../lib/region-crop';

export type RegionCrop = {
  crop: GifCropRect | null;
  draft: GifCropRect | null;
  disabled: boolean;
  setDraft: (rect: GifCropRect) => void;
  start: () => void;
  apply: () => void;
  cancel: () => void;
  reset: () => void;
};

export function useRegionCrop(
  media: Size,
  onSourceChange: (prev: Size, next: Size) => void,
): RegionCrop {
  const [crop, setCrop] = useState<GifCropRect | null>(null);
  const [draft, setDraftState] = useState<GifCropRect | null>(null);

  const commit = (next: GifCropRect | null): void => {
    const prev = sourceSize(media, crop);
    const size = sourceSize(media, next);
    setCrop(next);
    if (prev.width !== size.width || prev.height !== size.height) onSourceChange(prev, size);
  };

  const setDraft = (rect: GifCropRect): void => {
    setDraftState((cur) => (cur === null ? null : rect));
  };

  const apply = (): void => {
    if (draft === null) return;
    commit(isFullRegion(draft, media) ? null : draft);
    setDraftState(null);
  };

  const reset = (): void => {
    if (draft === null) commit(null);
    else setDraftState(fullRegion(media));
  };

  return {
    crop,
    draft,
    disabled: media.width < CROP_MIN || media.height < CROP_MIN,
    setDraft,
    start: (): void => setDraftState(crop ?? fullRegion(media)),
    apply,
    cancel: (): void => setDraftState(null),
    reset,
  };
}
