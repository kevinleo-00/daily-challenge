import { useState } from 'react';
import { useI18n } from '../i18n';
import { navigate } from '../route';
import { ChallengeEditor } from './ChallengeEditor';
import { EmptyState } from './EmptyState';

/** The empty state of any screen that needs a challenge: an invitation to create one. */
export function NoChallenge() {
  const { t } = useI18n();
  const [creating, setCreating] = useState(false);
  return (
    <>
      <EmptyState
        icon="dumbbell"
        title={t.today.emptyTitle}
        body={t.today.emptyBody}
        action={
          <button type="button" className="button" onClick={() => setCreating(true)}>
            {t.today.create}
          </button>
        }
      />
      {creating && <ChallengeEditor onClose={() => setCreating(false)} onCreated={() => navigate({ name: 'today' })} />}
    </>
  );
}
