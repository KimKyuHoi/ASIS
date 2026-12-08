import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import AnnotateOverlay from './component/AnnotateOverlay';
import { initAnnotateIpc } from './lib/annotate-ipc';
import { setLanguage } from '../../shared/i18n/language';
import './asset/styles.css';

setLanguage(window.i18n.getLanguage());
window.i18n.onLanguageChanged(setLanguage);

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('바로 주석 창의 #root 를 찾지 못했다.');
}

initAnnotateIpc();

createRoot(rootElement).render(
  <StrictMode>
    <AnnotateOverlay />
  </StrictMode>,
);
