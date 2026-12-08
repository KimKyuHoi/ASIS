import type { JSX } from 'react';
import { useLanguage } from '../../../../shared/i18n/use-language';
import { showsDiffOn } from '../../lib/review-view';
import type { ReviewData } from '../../lib/review-store';
import { compareReviewStrings } from '../../lib/strings';
import type { ReviewView } from '../../types/review';
import { ImagePane } from './ImagePane';

type ReviewStageProps = { data: ReviewData; view: ReviewView };

export function ReviewStage({ data, view }: ReviewStageProps): JSX.Element {
  const t = compareReviewStrings[useLanguage()];
  if (data.status === 'loading') {
    return <p className="review__status">{t.loading}</p>;
  }
  if (data.status === 'error') {
    return <p className="review__status review__status--error">{t.loadFailed(data.message)}</p>;
  }
  const { images } = data;
  if (view.mode === 'flip') {
    return (
      <div className="review__panes review__panes--single">
        <ImagePane
          images={images}
          side={view.shown}
          label={t[view.shown]}
          diff={showsDiffOn(view, view.shown)}
        />
      </div>
    );
  }
  return (
    <div className="review__panes">
      <ImagePane images={images} side="before" label={t.before} diff={showsDiffOn(view, 'before')} />
      <ImagePane images={images} side="after" label={t.after} diff={showsDiffOn(view, 'after')} />
    </div>
  );
}
