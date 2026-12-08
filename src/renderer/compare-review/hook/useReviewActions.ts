import { useState } from 'react';
import { useLanguage } from '../../../shared/i18n/use-language';
import { errorMessage } from '../lib/error-message';
import { compareReviewStrings } from '../lib/strings';

export type ReviewNotice = { tone: 'success' | 'danger'; text: string };

export function useReviewActions(highlight: boolean): {
  busy: boolean;
  notice: ReviewNotice | null;
  openInEditor: () => void;
  copy: () => void;
  close: () => void;
} {
  const t = compareReviewStrings[useLanguage()];
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<ReviewNotice | null>(null);

  const run = (action: () => Promise<void>, success: string | null): void => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    action().then(() => {
      if (success !== null) setNotice({ tone: 'success', text: success });
    }).catch((err: unknown) => {
      setNotice({ tone: 'danger', text: t.actionFailed(errorMessage(err)) });
    }).finally(() => {
      setBusy(false);
    });
  };

  return {
    busy,
    notice,
    openInEditor: () => run(() => window.compareReview.openInEditor(highlight), null),
    copy: () => run(() => window.compareReview.copy(highlight), t.copied),
    close: () => window.compareReview.close(),
  };
}
