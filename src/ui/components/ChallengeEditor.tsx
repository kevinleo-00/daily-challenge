import { useState } from 'react';
import { isValidChallenge } from '../../domain/challenge';
import { parseLocalDate, today } from '../../domain/dates';
import type { Challenge, ChallengeId, ChallengeItem, ItemId } from '../../domain/types';
import { useDispatch } from '../../store/react';
import { type Messages, useI18n } from '../i18n';
import { newId } from '../ids';
import { Icon } from './Icon';
import { NumberField } from './NumberField';
import { Sheet } from './Sheet';

/** A ready-made challenge: start today, 75 days, 100 of each classic exercise. */
function template(t: Messages): Challenge {
  return {
    id: newId<ChallengeId>(),
    name: t.editor.defaultName,
    startDate: today(),
    lengthDays: 75,
    items: t.editor.defaultItems.map((name) => ({ id: newId<ItemId>(), name, target: 100 })),
  };
}

const trimmed = (c: Challenge): Challenge => ({
  ...c,
  name: c.name.trim(),
  items: c.items.map((item) => ({ ...item, name: item.name.trim() })),
});

/** Creates a challenge (and makes it active), or edits `challenge` when given. */
export function ChallengeEditor({ challenge, onClose, onCreated }: { challenge?: Challenge; onClose: () => void; onCreated?: () => void }) {
  const dispatch = useDispatch();
  const { t } = useI18n();
  const [draft, setDraft] = useState<Challenge>(() => challenge ?? template(t));
  const editing = challenge !== undefined;
  const result = trimmed(draft);
  const valid = isValidChallenge(result);

  const setItem = (index: number, patch: Partial<ChallengeItem>) =>
    setDraft((d) => ({ ...d, items: d.items.with(index, { ...d.items[index]!, ...patch }) }));

  return (
    <Sheet title={editing ? t.editor.editTitle : t.editor.newTitle} onClose={onClose} tall>
      <form
        className="stack editor"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          dispatch({ type: editing ? 'challenge/update' : 'challenge/create', challenge: result });
          onClose();
          if (!editing) onCreated?.();
        }}
      >
        <label className="field">
          <span>{t.editor.name}</span>
          <input
            className="text-field"
            autoCapitalize="sentences"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.currentTarget.value })}
          />
        </label>
        <div className="field-row">
          <label className="field">
            <span>{t.editor.startDate}</span>
            <input
              className="text-field"
              type="date"
              required
              value={draft.startDate}
              onChange={(e) => {
                const date = parseLocalDate(e.currentTarget.value);
                if (date) setDraft({ ...draft, startDate: date });
              }}
            />
          </label>
          <label className="field">
            <span>{t.editor.length}</span>
            <NumberField label={t.editor.length} placeholder="75" value={draft.lengthDays} onCommit={(n) => setDraft({ ...draft, lengthDays: n })} />
          </label>
        </div>

        <fieldset className="field items-field">
          <legend>{t.editor.exercises}</legend>
          <ul className="editor-items">
            {draft.items.map((item, i) => (
              <li key={item.id} className="editor-item">
                <input
                  className="text-field"
                  aria-label={t.editor.exerciseName(i + 1)}
                  placeholder={t.editor.newExercise}
                  autoCapitalize="words"
                  value={item.name}
                  onChange={(e) => setItem(i, { name: e.currentTarget.value })}
                />
                <NumberField label={t.editor.exerciseTarget(i + 1)} placeholder="100" value={item.target} onCommit={(n) => setItem(i, { target: n })} />
                <span className="editor-per-day">{t.editor.perDay}</span>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={t.editor.removeExercise(i + 1)}
                  disabled={draft.items.length === 1}
                  onClick={() => setDraft({ ...draft, items: draft.items.filter((_, j) => j !== i) })}
                >
                  <Icon name="trash" size={20} />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="add-row"
            onClick={() => setDraft({ ...draft, items: [...draft.items, { id: newId<ItemId>(), name: '', target: 100 }] })}
          >
            <Icon name="plus" size={20} />
            {t.editor.addExercise}
          </button>
        </fieldset>

        {editing && <p className="group-note">{t.editor.editNote}</p>}

        <button type="submit" className="button" disabled={!valid}>
          {editing ? t.common.save : t.editor.start}
        </button>
      </form>
    </Sheet>
  );
}
