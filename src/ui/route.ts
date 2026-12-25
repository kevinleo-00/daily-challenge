import { useSyncExternalStore } from 'react';
import { parseLocalDate } from '../domain/dates';
import type { LocalDate } from '../domain/types';

export type Route =
  | { name: 'today' }
  | { name: 'calendar' }
  | { name: 'day'; date: LocalDate }
  | { name: 'photos' }
  | { name: 'settings' };

export function parseRoute(hash: string): Route {
  const [, first, second] = hash.replace(/^#/, '').split('/');
  if (first === 'calendar') {
    const date = parseLocalDate(second);
    return date ? { name: 'day', date } : { name: 'calendar' };
  }
  if (first === 'photos') return { name: 'photos' };
  if (first === 'settings') return { name: 'settings' };
  return { name: 'today' };
}

export function href(route: Route): string {
  switch (route.name) {
    case 'today':
      return '#/';
    case 'calendar':
      return '#/calendar';
    case 'day':
      return `#/calendar/${route.date}`;
    case 'photos':
      return '#/photos';
    case 'settings':
      return '#/settings';
  }
}

export function navigate(route: Route) {
  location.hash = href(route);
}

const subscribe = (cb: () => void) => {
  addEventListener('hashchange', cb);
  return () => removeEventListener('hashchange', cb);
};

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  return parseRoute(hash);
}
