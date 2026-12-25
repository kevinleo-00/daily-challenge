import { dayNumber } from './challenge';
import type { AppState, Challenge, ChallengeId, ItemId, LocalDate, LogId, RepLog, Settings } from './types';

export type Action =
  | { type: 'challenge/create'; challenge: Challenge }
  | { type: 'challenge/update'; challenge: Challenge }
  | { type: 'challenge/delete'; id: ChallengeId }
  | { type: 'challenge/activate'; id: ChallengeId }
  | {
      type: 'log/add';
      id: LogId;
      challengeId: ChallengeId;
      itemId: ItemId;
      date: LocalDate;
      reps: number;
      /** Days after this one are not loggable yet. */
      today: LocalDate;
    }
  | { type: 'log/undo'; challengeId: ChallengeId; itemId: ItemId; date: LocalDate }
  | { type: 'settings/update'; patch: Partial<Settings> }
  | { type: 'state/replace'; state: AppState };

/**
 * The only way app state changes. Pure and deterministic: ids and dates arrive
 * in the action. Actions that target a missing record, or that a rule forbids,
 * return `state` as is.
 */
export function reduce(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'challenge/create': {
      const { challenge } = action;
      return { ...state, challenges: { ...state.challenges, [challenge.id]: challenge }, activeChallengeId: challenge.id };
    }

    case 'challenge/update': {
      const { challenge } = action;
      if (!state.challenges[challenge.id]) return state;
      const items = new Set(challenge.items.map((item) => item.id));
      return {
        ...state,
        challenges: { ...state.challenges, [challenge.id]: challenge },
        logs: keepLogs(state.logs, (log) => log.challengeId !== challenge.id || items.has(log.itemId)),
      };
    }

    case 'challenge/delete': {
      if (!state.challenges[action.id]) return state;
      const challenges = { ...state.challenges };
      delete challenges[action.id];
      const activeChallengeId =
        state.activeChallengeId === action.id ? ((Object.keys(challenges)[0] as ChallengeId | undefined) ?? null) : state.activeChallengeId;
      return { ...state, challenges, activeChallengeId, logs: keepLogs(state.logs, (log) => log.challengeId !== action.id) };
    }

    case 'challenge/activate':
      if (!state.challenges[action.id] || state.activeChallengeId === action.id) return state;
      return { ...state, activeChallengeId: action.id };

    case 'log/add': {
      const challenge = state.challenges[action.challengeId];
      if (
        !challenge ||
        !challenge.items.some((item) => item.id === action.itemId) ||
        dayNumber(challenge, action.date) === null ||
        action.date > action.today ||
        !Number.isInteger(action.reps) ||
        action.reps < 1
      ) {
        return state;
      }
      const log: RepLog = { id: action.id, challengeId: action.challengeId, date: action.date, itemId: action.itemId, reps: action.reps };
      return { ...state, logs: { ...state.logs, [log.id]: log } };
    }

    case 'log/undo': {
      const last = Object.values(state.logs).findLast(
        (log) => log.challengeId === action.challengeId && log.itemId === action.itemId && log.date === action.date,
      );
      if (!last) return state;
      return { ...state, logs: keepLogs(state.logs, (log) => log !== last) };
    }

    case 'settings/update': {
      const changed = Object.entries(action.patch).some(([k, v]) => state.settings[k as keyof Settings] !== v);
      return changed ? { ...state, settings: { ...state.settings, ...action.patch } } : state;
    }

    case 'state/replace':
      return action.state;
  }
}

/** The logs that pass `keep`, in their original order. */
function keepLogs(logs: Record<LogId, RepLog>, keep: (log: RepLog) => boolean): Record<LogId, RepLog> {
  return Object.fromEntries(Object.entries(logs).filter(([, log]) => keep(log))) as Record<LogId, RepLog>;
}
