import { captureWindow } from '../capture/capture';
import { openPermissionSettings } from '../permissions';
import { hiddenWindows } from '../windows/hiddenWindows';
import type { TrayMenuHandlers } from '../tray';
import { tMain } from '../i18n/strings';
import {
  historyWindow,
  patchHistoryWindow,
  pinWindow,
  rulerOverlay,
  settingsWindow,
} from './managers';
import {
  captureFullscreenByScope,
  handleCapture,
  handleClipboardPin,
  handleDelayedFullscreen,
  handleDelayedRegion,
  handleRegionCapture,
} from './captureFlows';
import { handleGif, handleScrollCapture, handleStepGuide, handleVideo } from './recordingFlows';
import { handleCompareCapture } from './compareFlows';
import { openGifStudioPicker, openImageStudioPicker } from './fileOpen';
import { notifyInfo } from './notify';
import { exclusiveOf } from './studioExclusive';

/**
 * 트레이 메뉴·전역 단축키가 함께 쓰는 동작 표. 각 동작은 사용 시점의 언어로 문구를 읽는다.
 * 기능을 시작하는 동작은 exclusiveOf 로 감싸 떠 있는 스튜디오를 먼저 닫는다 (스튜디오는 하나만).
 * 설정·히스토리·핀 정리 같은 보조 동작은 스튜디오를 그대로 둔다.
 */
export function createMenuHandlers(): TrayMenuHandlers {
  return {
    onFullscreen: exclusiveOf(() =>
      handleCapture(tMain().capture.labelFullscreen, captureFullscreenByScope)),
    onWindow: exclusiveOf(() => handleCapture(tMain().capture.labelWindow, captureWindow)),
    onRegion: exclusiveOf(handleRegionCapture),
    onDelayedFullscreen: exclusiveOf(handleDelayedFullscreen),
    onDelayedRegion: exclusiveOf(handleDelayedRegion),
    onDisableClickThrough: () => {
      // 실제로 해제된 핀 수 — 고정 안 된 핀까지 세지 않는다.
      const released = pinWindow.disableAllClickThrough();
      if (released > 0) notifyInfo(tMain().pin.disableClickThrough(released));
    },
    onCloseAllPins: () => {
      const n = pinWindow.count();
      pinWindow.closeAll();
      if (n > 0) notifyInfo(tMain().pin.closed(n));
    },
    onGif: exclusiveOf(handleGif),
    onVideo: exclusiveOf(handleVideo),
    onClipboardPin: exclusiveOf(handleClipboardPin),
    onSettings: () => settingsWindow.show(),
    onHistory: () => historyWindow.show(),
    onImageStudio: exclusiveOf(openImageStudioPicker, ['gif', 'compare']),
    onPatchHistory: () => patchHistoryWindow.show(),
    onRuler: exclusiveOf(() => rulerOverlay.open()),
    onScrollCapture: exclusiveOf(handleScrollCapture),
    onCompareCapture: exclusiveOf(handleCompareCapture),
    onStepGuide: exclusiveOf(handleStepGuide),
    onGifStudio: exclusiveOf(openGifStudioPicker, ['image', 'compare']),
    onOpenPermissions: openPermissionSettings,
    onRestoreHidden: () => hiddenWindows.restoreAll(),
  };
}
