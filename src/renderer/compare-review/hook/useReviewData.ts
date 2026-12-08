import { useSyncExternalStore } from 'react';
import { getReviewData, subscribeReviewData, type ReviewData } from '../lib/review-store';

export function useReviewData(): ReviewData {
  return useSyncExternalStore(subscribeReviewData, getReviewData);
}
