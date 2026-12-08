import { useEffect, useEffectEvent } from 'react';

function isControlTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('input, select, textarea, button') !== null;
}

export function useCropKeyboard(cropping: boolean, apply: () => void): void {
  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (!cropping || e.key !== 'Enter' || e.isComposing || isControlTarget(e.target)) return;
    e.preventDefault();
    apply();
  });

  useEffect(() => {
    const handle = (e: KeyboardEvent): void => onKeyDown(e);
    window.addEventListener('keydown', handle, true);
    return () => window.removeEventListener('keydown', handle, true);
  }, []);
}
