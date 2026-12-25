import { useSyncExternalStore } from 'react';

export type Route = { name: 'settings' };


export function href(route: Route): string {
  switch (route.name) {
    case 'settings':
      return '#/settings';
  }
}

const subscribe = (cb: () => void) => {
  addEventListener('hashchange', cb);
  return () => removeEventListener('hashchange', cb);
};

export function useRoute(): Route {
  useSyncExternalStore(subscribe, () => location.hash);
  return { name: 'settings' };
}
