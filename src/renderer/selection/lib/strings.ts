import { defineDict } from '../../../shared/i18n/language';

/**
 * 영역 선택·측정 오버레이의 사용자 노출 문자열.
 * 캡처 성능 임계 경로라 렌더에서는 `selectionStrings[useLanguage()]` 조회만 한다.
 */
export const selectionStrings = defineDict({
  ko: {
    copied: '복사됨',
    hintCancel: '취소',
    hintSelect: '드래그하여 영역을 선택하세요',
    hintColorCopy: '우클릭으로 색상 복사',
    rulerLabel: '측정',
    rulerClear: '측정 지우기',
    rulerClose: '닫기',
    rulerHint: '드래그하여 거리·치수를 측정하세요',
    aspectLabel: '비율',
    aspectFree: '자유',
    aspectCustom: '사용자 지정',
    aspectCustomField: '사용자 지정 비율 (가로:세로)',
    aspectCustomApply: '적용',
    aspectCustomError: '가로:세로 양수로 입력하세요 (예: 3:2, 최대 100배 차이)',
    aspectKeysHint: '1–5 비율',
  },
  en: {
    copied: 'copied',
    hintCancel: 'Cancel',
    hintSelect: 'Drag to select an area',
    hintColorCopy: 'Right-click to copy color',
    rulerLabel: 'Measure',
    rulerClear: 'Clear',
    rulerClose: 'Close',
    rulerHint: 'Drag to measure distance & size',
    aspectLabel: 'Ratio',
    aspectFree: 'Free',
    aspectCustom: 'Custom',
    aspectCustomField: 'Custom ratio (width:height)',
    aspectCustomApply: 'Apply',
    aspectCustomError: 'Enter two positive numbers as W:H (e.g. 3:2, up to 100× apart)',
    aspectKeysHint: '1–5 ratio',
  },
});
