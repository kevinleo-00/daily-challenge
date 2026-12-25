import { useSyncExternalStore } from 'react';
import { today } from '../domain/dates';

/** Re-checks the date just after local midnight, and when the app comes back from the background. */
function subscribe(onChange: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  const schedule = () => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = setTimeout(() => {
      onChange();
      schedule();
    }, midnight.getTime() - now.getTime() + 500);
  };
  schedule();
  document.addEventListener('visibilitychange', onChange);
  return () => {
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onChange);
  };
}

/** Today's local date, which rolls over at midnight while the app stays open. */
export function useToday() {
  return useSyncExternalStore(subscribe, today);
}
