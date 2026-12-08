import type { JSX } from 'react';
import type { RegionCrop } from '../../hook/useRegionCrop';
import type { ExportSettings } from '../../lib/export-settings';
import type { Size } from '../../lib/region-crop';
import { CropField } from './CropField';
import { DimensionFields } from './DimensionFields';
import { OutputFields } from './OutputFields';

/**
 * 출력 설정 — 레퍼런스 변환 UI 의 좌(영역·크기·속도)/우(FPS·품질·반복) 두 묶음.
 * 값 자체는 상위(Workspace)가 소유한다.
 */
export function ExportPanel({
  source,
  settings,
  onChange,
  crop,
}: {
  source: Size;
  settings: ExportSettings;
  onChange: (next: ExportSettings) => void;
  crop: { state: RegionCrop; onStart: () => void };
}): JSX.Element {
  const patch = (p: Partial<ExportSettings>): void => onChange({ ...settings, ...p });
  return (
    <div className="export-panel">
      <section className="export-panel__column">
        <CropField crop={crop.state} onStart={crop.onStart} />
        <DimensionFields source={source} settings={settings} onPatch={patch} />
      </section>
      <section className="export-panel__column">
        <OutputFields settings={settings} onPatch={patch} />
      </section>
    </div>
  );
}
