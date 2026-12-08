import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import CompareCapture from './component/CompareCapture';
import { setLanguage } from '../../shared/i18n/language';
import './asset/styles.css';

setLanguage(window.i18n.getLanguage());
window.i18n.onLanguageChanged(setLanguage);

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('전후 비교 캡처 알약 #root 못 찾음');
}

createRoot(rootElement).render(
  <StrictMode>
    <CompareCapture />
  </StrictMode>,
);
