import { systemPreferences } from 'electron';

export async function ensureMicAccess(): Promise<boolean> {
  const status = systemPreferences.getMediaAccessStatus('microphone');
  if (status === 'granted') return true;
  if (status === 'not-determined') return systemPreferences.askForMediaAccess('microphone');
  return false;
}
