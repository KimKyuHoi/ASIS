import type Konva from 'konva';
import { useEditorStore } from '../../editor/lib/store';
import { stageToDataUrl } from '../../editor/lib/editor-actions';
import { snapshotProject } from '../../editor/lib/editor-project';

export type ExportSource = { stage: Konva.Stage | null; bgImage: HTMLImageElement | null };

type Exported = { dataUrl: string; width: number; height: number };

function exportPng({ stage, bgImage }: ExportSource): Exported {
  if (!stage || !bgImage) throw new Error('annotate export: stage 또는 배경 이미지가 없다');
  const { imageWidth } = useEditorStore.getState();
  const pixelRatio = bgImage.naturalWidth / imageWidth;
  return {
    dataUrl: stageToDataUrl(stage, pixelRatio),
    width: bgImage.naturalWidth,
    height: bgImage.naturalHeight,
  };
}

export function copyAnnotation(source: ExportSource): Promise<void> {
  return window.annotate.copy(exportPng(source).dataUrl, snapshotProject());
}

export function saveAnnotation(source: ExportSource): Promise<{ path: string }> {
  return window.annotate.saveFolder(exportPng(source).dataUrl);
}

export function pinAnnotation(source: ExportSource): Promise<void> {
  const { dataUrl, width, height } = exportPng(source);
  return window.annotate.pin(dataUrl, width, height, snapshotProject());
}

export function openAnnotationInEditor(): Promise<void> {
  return window.annotate.openEditor(snapshotProject());
}

export function closeAnnotation(): void {
  window.annotate.close();
}
