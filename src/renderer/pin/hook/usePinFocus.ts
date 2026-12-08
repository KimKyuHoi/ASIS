import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('focus', onChange);
  window.addEventListener('blur', onChange);
  return () => {
    window.removeEventListener('focus', onChange);
    window.removeEventListener('blur', onChange);
  };
}

function getSnapshot(): boolean {
  return document.hasFocus();
}

export function usePinFocus(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot);
}
