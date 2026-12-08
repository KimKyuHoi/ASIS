import type { CompareReviewAPI } from '../../../main/compare-capture/types';

declare global {
  interface Window {
    compareReview: CompareReviewAPI;
  }
}
