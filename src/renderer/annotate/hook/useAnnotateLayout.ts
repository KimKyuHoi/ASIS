import { useSyncExternalStore } from 'react';
import type { AnnotateLayout } from '../../../shared/annotate-layout';
import { getLayout, subscribeLayout } from '../lib/layout-store';

export function useAnnotateLayout(): AnnotateLayout | null {
  return useSyncExternalStore(subscribeLayout, getLayout);
}
