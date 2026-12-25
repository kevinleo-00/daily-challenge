import type { AppState, Settings } from './types';

export type Action = { type: 'settings/update'; patch: Partial<Settings> } | { type: 'state/replace'; state: AppState };

/**
 * The only way app state changes. Pure and deterministic: ids and dates arrive
 * in the action. Actions that target a missing record return `state` as is.
 */
export function reduce(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'settings/update': {
      const changed = Object.entries(action.patch).some(([k, v]) => state.settings[k as keyof Settings] !== v);
      return changed ? { ...state, settings: { ...state.settings, ...action.patch } } : state;
    }

    case 'state/replace':
      return action.state;
  }
}
