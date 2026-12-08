import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import CompareReview from './component/CompareReview';
import { initReviewData } from './lib/review-store';
import { setLanguage } from '../../shared/i18n/language';
import './asset/styles.css';

setLanguage(window.i18n.getLanguage());
window.i18n.onLanguageChanged(setLanguage);

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('전후 비교 리뷰 창의 #root 를 찾지 못했다.');
}

initReviewData();

createRoot(rootElement).render(
  <StrictMode>
    <CompareReview />
  </StrictMode>,
);
