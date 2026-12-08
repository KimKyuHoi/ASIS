import type { HotkeyConfig, MiscConfig } from '../main/settings';
import type { Language } from '../shared/i18n/language';
import type { RunningFeature } from '../shared/running-features';
import type { EditorHotkeyConfig } from '../shared/editor-hotkeys';
import type { HistoryEntry } from '../main/captureHistory';
import type { PinClickThroughState, PinLoadPayload } from '../shared/pin';
import type { GuideDraft, GuideEdits, GuideSaveResult } from '../shared/step-guide';
import type { AspectChoice } from '../shared/selection-aspect';
import type { AnnotateAPI } from '../shared/annotate';

type Rect = {
  x: number;
  y: number;
  w: number;
  h: number;
  windowId?: number;
};

type WindowInfo = { id: number; name: string; x: number; y: number; w: number; h: number };

/** main 의 displaySnapshot.ts 와 동일 형태 — raw 는 BGRA 픽셀(스트라이드 없음). */
type BackgroundPayload =
  | { kind: 'raw'; data: Uint8Array; width: number; height: number } |
  { kind: 'dataUrl'; dataUrl: string };

type SelectionAPI = {
  capture: (rect: Rect) => Promise<void>;
  cancel: () => void;
  onBackground: (callback: (payload: BackgroundPayload) => void) => () => void;
  onWindows: (callback: (windows: WindowInfo[]) => void) => () => void;
  ready: () => void;
  elementAt: (
    x: number,
    y: number,
  ) => Promise<{ x: number; y: number; w: number; h: number; name?: string } | null>;
  copyText: (text: string) => Promise<void>;
  getAspect: () => Promise<AspectChoice>;
  setAspect: (choice: AspectChoice) => Promise<void>;
  onAspectChanged: (callback: (choice: AspectChoice) => void) => () => void;
};

type EditorAPI = {
  onLoadImage: (
    callback: (imagePath: string, width: number, height: number) => void,
  ) => () => void;
  onLoadProject: (callback: (project: unknown) => void) => () => void;
  ready: () => void;
  copy: (dataUrl: string, project: unknown) => Promise<void>;
  cancel: () => void;
  pin: (...args: [dataUrl: string, w: number, h: number, project: unknown]) => Promise<void>;
  save: (dataUrl: string) => Promise<{ saved: boolean; path?: string }>;
  saveFolder: (dataUrl: string) => Promise<{ path: string }>;
  getHotkeys: () => Promise<EditorHotkeyConfig>;
  onHotkeysChanged: (callback: (hotkeys: EditorHotkeyConfig) => void) => () => void;
};

type PinAPI = {
  onLoadImage: (callback: (payload: PinLoadPayload) => void) => () => void;
  onClickThroughChanged: (callback: (state: PinClickThroughState) => void) => () => void;
  ready: () => void;
  close: () => void;
  setSize: (w: number, h: number) => void;
  setClickThrough: (enabled: boolean) => void;
};

type RecorderAPI = {
  stop: () => void;
  cancel: () => void;
  getFrameCount: () => Promise<number>;
  onEncoding: (callback: () => void) => () => void;
  onTriggerStop: (callback: () => void) => () => void;
  onTriggerCancel: (callback: () => void) => () => void;
};

type VideoRecorderAPI = {
  stop: () => void;
  cancel: () => void;
  onTriggerStop: (callback: () => void) => () => void;
  onTriggerCancel: (callback: () => void) => () => void;
};

type SettingsAPI = {
  get: () => Promise<HotkeyConfig>;
  set: (hotkeys: HotkeyConfig) => Promise<void>;
  getFolder: () => Promise<string>;
  pickFolder: () => Promise<string | null>;
  getMisc: () => Promise<MiscConfig>;
  setMisc: (misc: MiscConfig) => Promise<void>;
  close: () => void;
  setHotkeyRecording: (active: boolean) => void;
  getRunningFeatures: () => Promise<RunningFeature[]>;
  getEditorHotkeys: () => Promise<EditorHotkeyConfig>;
  setEditorHotkeys: (hotkeys: EditorHotkeyConfig) => Promise<void>;
};

type HistoryAPI = {
  list: () => Promise<HistoryEntry[]>;
  copy: (dataUrl: string) => Promise<void>;
  pin: (dataUrl: string, w: number, h: number) => Promise<void>;
  edit: (id: string) => Promise<void>;
};

type PatchNote = {
  version: string;
  name: string;
  /** 언어별 마크다운 (src/main/patch-notes/patchNotes.ts 와 동일 형태). */
  body: Record<'ko' | 'en', string>;
  /** null = 아직 GitHub 에 게시되지 않은 버전(번들 노트만 있음). */
  date: string | null;
  url: string;
  bundled: boolean;
};

type PatchHistoryAPI = {
  list: () => Promise<PatchNote[]>;
  openUrl: (url: string) => Promise<void>;
};

type StepGuideState = {
  stepCount: number;
  gifRecording: boolean;
};

type StepGuideAPI = {
  onState: (callback: (state: StepGuideState) => void) => () => void;
  startGif: () => void;
  stopGif: () => void;
  stop: (format: 'markdown' | 'html') => void;
  cancel: () => void;
};

type I18nAPI = {
  /** 현재 언어 동기 조회 — 엔트리 main.tsx 가 첫 렌더 전에 호출한다. */
  getLanguage: () => Language;
  setLanguage: (lang: Language) => Promise<void>;
  onLanguageChanged: (callback: (lang: Language) => void) => () => void;
  completeOnboarding: () => void;
};

type ScrollCaptureAPI = {
  stop: () => void;
  cancel: () => void;
  chooseDirection: (direction: 'up' | 'down') => void;
  getProgress: () => Promise<{ frames: number; height: number; gaps: number }>;
  onStitching: (callback: () => void) => () => void;
  onTriggerStop: (callback: () => void) => () => void;
  onTriggerCancel: (callback: () => void) => () => void;
};

type CompareCaptureAPI = {
  takeAfter: () => void;
  cancel: () => void;
  onBusy: (callback: () => void) => () => void;
};

type StepGuideEditorAPI = {
  getDraft: () => Promise<GuideDraft>;
  save: (edits: GuideEdits) => Promise<GuideSaveResult>;
};

declare global {
  // eslint: .d.ts 는 consistent-type-definitions 룰 예외 (interface 필요 — Window augment).
  interface Window {
    selection: SelectionAPI;
    editor: EditorAPI;
    pin: PinAPI;
    recorder: RecorderAPI;
    videoRecorder: VideoRecorderAPI;
    settings: SettingsAPI;
    captureHistory: HistoryAPI;
    patchHistory: PatchHistoryAPI;
    stepGuide: StepGuideAPI;
    stepGuideEditor: StepGuideEditorAPI;
    scrollCapture: ScrollCaptureAPI;
    compareCapture: CompareCaptureAPI;
    i18n: I18nAPI;
    annotate: AnnotateAPI;
  }
}
