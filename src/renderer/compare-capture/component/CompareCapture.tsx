import type { JSX } from 'react';
import { HudButton, HudPill, HudSpinner } from '../../design-system/component';
import { useLanguage } from '../../../shared/i18n/use-language';
import { useCompareCaptureSession } from '../hook/useCompareCaptureSession';
import { compareCaptureStrings } from '../lib/strings';

export default function CompareCapture(): JSX.Element {
  const t = compareCaptureStrings[useLanguage()];
  const { phase, takeAfter, cancel } = useCompareCaptureSession();

  if (phase === 'composing') {
    return (
      <HudPill label={t.hudLabel} className="compare-capture">
        <HudSpinner />
        <span className="compare-capture__text">{t.composing}</span>
      </HudPill>
    );
  }
  return (
    <HudPill label={t.hudLabel} className="compare-capture">
      <span className="compare-capture__badge">{t.badge}</span>
      <span className="compare-capture__text">{t.prompt}</span>
      <span className="compare-capture__actions">
        <HudButton variant="stop" title={t.afterTitle} onClick={takeAfter}>
          {t.after}
        </HudButton>
        <HudButton title={t.cancelTitle} onClick={cancel}>
          {t.cancel}
        </HudButton>
      </span>
    </HudPill>
  );
}
