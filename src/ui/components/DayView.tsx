import { useState } from 'react';
import { dayReps, dayStatus } from '../../domain/challenge';
import type { Challenge, ChallengeItem, LocalDate, LogId } from '../../domain/types';
import { useAppState, useDispatch } from '../../store/react';
import { useI18n } from '../i18n';
import { newId } from '../ids';
import { Icon } from './Icon';
import { NumberField } from './NumberField';
import { PhotoSlot } from './PhotoSlot';
import { Ring } from './Ring';
import { Sheet } from './Sheet';

const QUICK_ADDS = [10, 25];

/** One challenge day: overall progress, a card per exercise to log reps, and the day's photo. */
export function DayView({ challenge, date, day, today }: { challenge: Challenge; date: LocalDate; day: number; today: LocalDate }) {
  const { logs } = useAppState();
  const dispatch = useDispatch();
  const { t } = useI18n();
  const [custom, setCustom] = useState<ChallengeItem | null>(null);
  const status = dayStatus(challenge, logs, date, today) ?? 'upcoming';
  const reps = dayReps(challenge, logs, date);
  const loggable = status !== 'upcoming';

  // Reps past an item's target do not make up for another item, so the ring counts each item up to its target.
  const goal = challenge.items.reduce((sum, item) => sum + item.target, 0);
  const counted = challenge.items.reduce((sum, item) => sum + Math.min(reps.get(item.id) ?? 0, item.target), 0);

  const log = (item: ChallengeItem, n: number) =>
    dispatch({ type: 'log/add', id: newId<LogId>(), challengeId: challenge.id, itemId: item.id, date, reps: n, today });
  const lastChunk = (item: ChallengeItem) =>
    Object.values(logs).findLast((l) => l.challengeId === challenge.id && l.itemId === item.id && l.date === date)?.reps;

  return (
    <>
      <section className="card day-hero">
        <Ring fraction={counted / goal} label={t.day.progress} />
        <div className="day-hero-text">
          <span className="status-pill" data-status={status}>
            {t.status[status]}
          </span>
          <span className="day-hero-reps">{t.day.repsTotal(counted, goal)}</span>
          {status === 'done' && <span className="day-hero-note">{t.day.complete}</span>}
          {status === 'upcoming' && <span className="day-hero-note">{t.day.notYet}</span>}
        </div>
      </section>

      <ul className="card-list item-list">
        {challenge.items.map((item) => {
          const n = reps.get(item.id) ?? 0;
          const last = lastChunk(item);
          return (
            <li key={item.id} className="card item-card" data-done={n >= item.target}>
              <div className="item-head">
                <h2>{item.name}</h2>
                <span className="item-count">
                  <strong>{n}</strong> / {item.target}
                </span>
              </div>
              <div
                className="bar"
                role="progressbar"
                aria-label={item.name}
                aria-valuemin={0}
                aria-valuemax={item.target}
                aria-valuenow={n}
              >
                <span style={{ width: `${Math.min(100, (n * 100) / item.target)}%` }} />
              </div>
              {loggable && (
                <div className="item-actions">
                  {QUICK_ADDS.map((amount) => (
                    <button key={amount} type="button" className="chip" aria-label={t.day.quickAdd(item.name, amount)} onClick={() => log(item, amount)}>
                      +{amount}
                    </button>
                  ))}
                  <button type="button" className="chip" aria-label={t.day.customLabel(item.name)} onClick={() => setCustom(item)}>
                    {t.day.custom}
                  </button>
                  <button
                    type="button"
                    className="chip undo"
                    aria-label={t.day.undo(item.name)}
                    disabled={last === undefined}
                    onClick={() => dispatch({ type: 'log/undo', challengeId: challenge.id, itemId: item.id, date })}
                  >
                    <Icon name="undo" size={18} />
                    {last !== undefined && <span>{last}</span>}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {loggable && <PhotoSlot challenge={challenge} date={date} day={day} />}

      {custom && <CustomRepsSheet item={custom} onAdd={(n) => log(custom, n)} onClose={() => setCustom(null)} />}
    </>
  );
}

function CustomRepsSheet({ item, onAdd, onClose }: { item: ChallengeItem; onAdd: (n: number) => void; onClose: () => void }) {
  const { t } = useI18n();
  const [reps, setReps] = useState(0);
  const valid = Number.isInteger(reps) && reps >= 1;
  return (
    <Sheet title={t.day.customTitle(item.name)} onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          onAdd(reps);
          onClose();
        }}
      >
        <label className="field">
          <span>{t.day.reps}</span>
          <NumberField label={t.day.reps} placeholder="15" value={reps} onCommit={setReps} autoFocus />
        </label>
        <button type="submit" className="button" disabled={!valid}>
          {t.common.add}
        </button>
      </form>
    </Sheet>
  );
}
