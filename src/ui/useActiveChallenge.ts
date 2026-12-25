import type { Challenge } from '../domain/types';
import { useAppState } from '../store/react';

export function useActiveChallenge(): Challenge | null {
  const { challenges, activeChallengeId } = useAppState();
  return (activeChallengeId && challenges[activeChallengeId]) || null;
}
