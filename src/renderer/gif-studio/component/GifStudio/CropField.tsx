import type { JSX } from 'react';
import { Button } from '../../../design-system/component';
import { useLanguage } from '../../../../shared/i18n/use-language';
import type { RegionCrop } from '../../hook/useRegionCrop';
import { gifStudioStrings } from '../../lib/strings';

export function CropField({
  crop,
  onStart,
}: {
  crop: RegionCrop;
  onStart: () => void;
}): JSX.Element {
  const t = gifStudioStrings[useLanguage()];
  const applied = crop.crop;
  const editing = crop.draft !== null;
  const label = applied === null ? t.cropWhole : t.cropApplied(applied.width, applied.height);
  return (
    <div className="field field--row crop-field">
      <span className="field__label crop-field__label">
        {t.cropRegion}
        <output>{label}</output>
      </span>
      <Button disabled={crop.disabled || editing} onClick={onStart}>
        {t.cropRegion}
      </Button>
      <Button disabled={applied === null || editing} onClick={crop.reset}>
        {t.cropReset}
      </Button>
    </div>
  );
}
