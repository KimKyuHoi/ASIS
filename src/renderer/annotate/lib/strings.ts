import { defineDict } from '../../../shared/i18n/language';

export const annotateStrings = defineDict({
  ko: {
    toolbarLabel: '바로 주석 도구',
    openEditor: '에디터에서 열기',
    save: '폴더에 저장 (⌘S)',
    close: '닫기 (esc)',
    copy: '복사',
    escConfirm: 'esc 를 한 번 더 누르면 주석을 버리고 닫습니다',
    saved: '저장했습니다',
    actionFailed: '처리하지 못했습니다 — 다시 시도해 주세요',
  },
  en: {
    toolbarLabel: 'Annotate tools',
    openEditor: 'Open in Editor',
    save: 'Save to folder (⌘S)',
    close: 'Close (esc)',
    copy: 'Copy',
    escConfirm: 'Press esc again to discard annotations and close',
    saved: 'Saved',
    actionFailed: 'Something went wrong — please try again',
  },
});
