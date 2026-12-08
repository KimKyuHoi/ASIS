import type { Shape } from '../types/shapes';
import { useEditorStore } from './store';

export type SaveBaseline = { shapes: Shape[]; cropCount: number };

let installed = false;
let baseline: SaveBaseline | null = null;

export function currentBaseline(): SaveBaseline {
  const s = useEditorStore.getState();
  return { shapes: s.shapes, cropCount: s.cropUndo.length };
}

function refresh(): void {
  const s = useEditorStore.getState();
  const dirty = baseline !== null &&
    (s.shapes !== baseline.shapes || s.cropUndo.length !== baseline.cropCount);
  document.documentElement.toggleAttribute('data-unsaved-edits', dirty);
}

export function markSaved(at: SaveBaseline = currentBaseline()): void {
  if (!installed) return;
  baseline = at;
  refresh();
}

export function installUnsavedMarker(): void {
  if (installed) throw new Error('installUnsavedMarker() 는 한 번만 호출한다');
  installed = true;
  useEditorStore.subscribe(refresh);
}
