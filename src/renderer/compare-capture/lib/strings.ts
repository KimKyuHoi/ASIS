import { defineDict } from '../../../shared/i18n/language';

export const compareCaptureStrings = defineDict({
  ko: {
    hudLabel: '전후 비교 캡처',
    badge: 'BEFORE ✓',
    prompt: '변경 후 화면을 준비한 뒤',
    after: 'After 찍기',
    afterTitle: '같은 영역을 다시 찍어 비교합니다 (Enter · 같은 메뉴/단축키)',
    cancel: '취소',
    cancelTitle: '취소 (ESC)',
    composing: '비교 이미지 만드는 중…',
  },
  en: {
    hudLabel: 'Before/After capture',
    badge: 'BEFORE ✓',
    prompt: 'Make your change, then',
    after: 'Take After',
    afterTitle: 'Captures the same area again and compares (Enter · same menu item/shortcut)',
    cancel: 'Cancel',
    cancelTitle: 'Cancel (ESC)',
    composing: 'Building comparison…',
  },
});
