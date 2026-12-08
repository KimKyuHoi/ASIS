import { useEffect, useRef, useState, type RefObject } from 'react';
import type Konva from 'konva';
import { useEditorStore } from '../../editor/lib/store';
import { decideEscape } from '../../../shared/annotate-layout';
import {
  closeAnnotation,
  copyAnnotation,
  openAnnotationInEditor,
  pinAnnotation,
  saveAnnotation,
} from '../lib/annotate-actions';

export type AnnotateNotice = 'esc' | 'saved' | 'failed';

const NOTICE_MS = 1500;

export type AnnotateActions = {
  notice: AnnotateNotice | null;
  copy: () => void;
  save: () => void;
  pin: () => void;
  openEditor: () => void;
  close: () => void;
  escape: () => void;
};

export function useAnnotateActions(
  stageRef: RefObject<Konva.Stage | null>,
  bgImage: HTMLImageElement | null,
): AnnotateActions {
  const [notice, setNotice] = useState<AnnotateNotice | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const escArmedAtRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
  }, []);

  const showNotice = (next: AnnotateNotice): void => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    setNotice(next);
    timerRef.current = setTimeout(() => setNotice(null), NOTICE_MS);
  };
  const report = (what: string) => (err: unknown): void => {
    console.error(`[asis annotate] ${what} 실패`, err);
    showNotice('failed');
  };
  const source = (): { stage: Konva.Stage | null; bgImage: HTMLImageElement | null } =>
    ({ stage: stageRef.current, bgImage });

  return {
    notice,
    copy: () => {
      copyAnnotation(source()).catch(report('copy'));
    },
    save: () => {
      saveAnnotation(source()).then(() => showNotice('saved'), report('save'));
    },
    pin: () => {
      pinAnnotation(source()).catch(report('pin'));
    },
    openEditor: () => {
      openAnnotationInEditor().catch(report('openEditor'));
    },
    close: closeAnnotation,
    escape: () => {
      const now = Date.now();
      const shapeCount = useEditorStore.getState().shapes.length;
      if (decideEscape(shapeCount, escArmedAtRef.current, now) === 'close') {
        closeAnnotation();
        return;
      }
      escArmedAtRef.current = now;
      showNotice('esc');
    },
  };
}
