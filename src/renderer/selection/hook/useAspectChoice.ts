import { useSyncExternalStore } from 'react';
import type { AspectChoice } from '../../../shared/selection-aspect';
import { getAspectChoice, subscribeAspectChoice } from '../lib/aspect-store';

export function useAspectChoice(): AspectChoice {
  return useSyncExternalStore(subscribeAspectChoice, getAspectChoice);
}
