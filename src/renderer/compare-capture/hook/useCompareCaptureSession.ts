import { useEffect, useEffectEvent, useState } from 'react';

type Phase = 'waiting' | 'composing';

export function useCompareCaptureSession(): {
  phase: Phase;
  takeAfter: () => void;
  cancel: () => void;
} {
  const [phase, setPhase] = useState<Phase>('waiting');

  const takeAfter = (): void => {
    setPhase('composing');
    window.compareCapture.takeAfter();
  };
  const cancel = (): void => {
    window.compareCapture.cancel();
  };

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (phase !== 'waiting') return;
    if (e.key === 'Escape') {
      e.preventDefault();
      cancel();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      takeAfter();
    }
  });

  useEffect(() => window.compareCapture.onBusy(() => {
    setPhase('composing');
  }), []);

  useEffect(() => {
    const handle = (e: KeyboardEvent): void => onKeyDown(e);
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, []);

  return { phase, takeAfter, cancel };
}
