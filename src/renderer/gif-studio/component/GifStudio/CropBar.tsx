import type { JSX } from 'react';
import { Button } from '../../../design-system/component';
import { useLanguage } from '../../../../shared/i18n/use-language';
import type { RegionCrop } from '../../hook/useRegionCrop';
import { gifStudioStrings } from '../../lib/strings';

export function CropBar({ crop }: { crop: RegionCrop }): JSX.Element | null {
  const t = gifStudioStrings[useLanguage()];
  const { draft } = crop;
  if (draft === null) return null;
  return (
    <div
      className="editor__crop-bar"
      role="toolbar"
      aria-label={t.cropRegion}
      onMouseDown={(e): void => e.nativeEvent.stopImmediatePropagation()}
    >
      <span className="editor__crop-hint">{t.cropHint}</span>
      <span className="editor__crop-size tabular">{t.cropSize(draft.width, draft.height)}</span>
      <Button variant="secondary" onClick={crop.reset}>
        {t.cropReset}
      </Button>
      <Button variant="secondary" onClick={crop.cancel}>
        {t.cropCancel}
      </Button>
      <Button variant="primary" onClick={crop.apply}>
        {t.cropApply}
        <span className="action__hint">↵</span>
      </Button>
    </div>
  );
}
