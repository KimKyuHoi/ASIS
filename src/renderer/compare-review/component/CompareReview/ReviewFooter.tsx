import type { JSX } from 'react';
import { Button } from '../../../design-system/component';
import { useLanguage } from '../../../../shared/i18n/use-language';
import type { ReviewNotice } from '../../hook/useReviewActions';
import { compareReviewStrings } from '../../lib/strings';

type ReviewFooterProps = {
  ready: boolean;
  busy: boolean;
  notice: ReviewNotice | null;
  onOpenInEditor: () => void;
  onCopy: () => void;
  onClose: () => void;
};

export function ReviewFooter(props: ReviewFooterProps): JSX.Element {
  const { ready, busy, notice } = props;
  const t = compareReviewStrings[useLanguage()];
  const disabled = !ready || busy;
  return (
    <footer className="review__footer">
      <p
        className={notice ? `review__notice review__notice--${notice.tone}` : 'review__notice'}
        role="status"
      >
        {busy ? t.working : notice?.text}
      </p>
      <Button title={t.closeTitle} onClick={props.onClose}>
        {t.close}
      </Button>
      <Button title={t.copyTitle} disabled={disabled} onClick={props.onCopy}>
        {t.copy}
      </Button>
      <Button
        variant="primary"
        title={t.openInEditorTitle}
        disabled={disabled}
        onClick={props.onOpenInEditor}
      >
        {t.openInEditor}
      </Button>
    </footer>
  );
}
