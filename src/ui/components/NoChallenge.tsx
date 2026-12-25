import { useState } from 'react';
import { useI18n } from '../i18n';
import { navigate } from '../route';
import { ChallengeEditor } from './ChallengeEditor';

/** The empty state of any screen that needs a challenge: an invitation to create one. */
export function NoChallenge() {
  const { t } = useI18n();
  const [creating, setCreating] = useState(false);
  return (
    <>
      <div className="empty">
        <p className="empty-title">{t.today.emptyTitle}</p>
        <p>{t.today.emptyBody}</p>
        <button type="button" className="button" onClick={() => setCreating(true)}>
          {t.today.create}
        </button>
      </div>
      {creating && <ChallengeEditor onClose={() => setCreating(false)} onCreated={() => navigate({ name: 'today' })} />}
    </>
  );
}
