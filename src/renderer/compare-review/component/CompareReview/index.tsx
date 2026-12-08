import type { JSX } from 'react';
import { useReviewActions } from '../../hook/useReviewActions';
import { useReviewData } from '../../hook/useReviewData';
import { useReviewView } from '../../hook/useReviewView';
import { ReviewFooter } from './ReviewFooter';
import { ReviewStage } from './ReviewStage';
import { ReviewToolbar } from './ReviewToolbar';

export default function CompareReview(): JSX.Element {
  const data = useReviewData();
  const { view, dispatch } = useReviewView();
  const actions = useReviewActions(view.diff);
  const changes = data.status === 'ready' ? data.images.boxes.length : null;
  return (
    <div className="review">
      <ReviewToolbar view={view} dispatch={dispatch} changes={changes} />
      <main className="review__stage">
        <ReviewStage data={data} view={view} />
      </main>
      <ReviewFooter
        ready={data.status === 'ready'}
        busy={actions.busy}
        notice={actions.notice}
        onOpenInEditor={actions.openInEditor}
        onCopy={actions.copy}
        onClose={actions.close}
      />
    </div>
  );
}
