import { useEffect, useReducer, type Dispatch } from 'react';
import { INITIAL_VIEW, keyCommandOf, reviewViewReducer } from '../lib/review-view';
import type { ReviewView, ReviewViewAction } from '../types/review';

export function useReviewView(): {
  view: ReviewView;
  dispatch: Dispatch<ReviewViewAction>;
} {
  const [view, dispatch] = useReducer(reviewViewReducer, INITIAL_VIEW);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const command = keyCommandOf({
        code: e.code,
        key: e.key,
        repeat: e.repeat,
        modified: e.metaKey || e.ctrlKey || e.altKey,
      });
      if (command === null) return;
      e.preventDefault();
      if (command === 'close') window.compareReview.close();
      else dispatch({ type: command });
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return { view, dispatch };
}
