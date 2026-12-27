import { type ReactNode, useEffect, useRef, useState } from 'react';
import { dayReps, dayStatus } from '../../domain/challenge';
import type { Challenge, ChallengeItem, ItemId, LocalDate, LogId, RepLog } from '../../domain/types';
import { useAppState, useDispatch } from '../../store/react';
import { useI18n } from '../i18n';
import { newId } from '../ids';
import { DayHero, type DayHeroContext } from './DayHero';
import { tap } from './feedback';
import { Icon } from './Icon';
import { NumberField } from './NumberField';
import { PhotoSlot } from './PhotoSlot';
import { Sheet } from './Sheet';
import { useToast } from './Toast';

const QUICK_ADDS = [10, 25];
/** How long the day-complete celebration plays: the `hero-burst` animation in styles.css and theme-pixel.css. */
const CELEBRATION_MS = 1100;

/** One challenge day: the hero with overall progress, a card per exercise to log reps, and the day's photo. */
export function DayView({
  challenge,
  date,
  day,
  today,
  context,
  belowHero,
}: {
  challenge: Challenge;
  date: LocalDate;
  day: number;
  today: LocalDate;
  /** What the hero adds around the day's own progress. */
  context: DayHeroContext;
  /** Shown between the hero and the exercise cards. */
  belowHero?: ReactNode;
}) {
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

  const toast = useToast();
  // Set when a log of ours finishes the day, and cleared when the celebration has played, so it covers
  // only that change. A new object each time, so finishing the day again restarts the timer. Never
  // stored, so a reload never replays the celebration.
  const [celebration, setCelebration] = useState<object | null>(null);
  useEffect(() => {
    if (!celebration) return;
    const timer = setTimeout(() => setCelebration(null), CELEBRATION_MS);
    return () => clearTimeout(timer);
  }, [celebration]);
  // Each item's card, where focus goes after the toast's Undo removes its button.
  const cards = useRef(new Map<ItemId, HTMLLIElement>());
  // The toast's Undo runs later; it reads the logs as they are then, not as they were when it was shown.
  const latestLogs = useRef(logs);
  useEffect(() => {
    latestLogs.current = logs;
  }, [logs]);

  const log = (item: ChallengeItem, n: number) => {
    const id = newId<LogId>();
    const finishes =
      status !== 'done' && challenge.items.every((i) => (reps.get(i.id) ?? 0) + (i.id === item.id ? n : 0) >= i.target);
    dispatch({ type: 'log/add', id, challengeId: challenge.id, itemId: item.id, date, reps: n, today });
    tap();
    if (finishes) setCelebration({});
    toast.show({
      text: finishes ? t.toast.dayComplete : t.toast.logged(n, item.name),
      action: {
        label: t.common.undo,
        // The same undo as the card's chip, but only while this chunk is still the item's latest.
        run: () => {
          if (lastLog(latestLogs.current, item)?.id === id) dispatch({ type: 'log/undo', challengeId: challenge.id, itemId: item.id, date });
        },
        focusAfter: () => cards.current.get(item.id) ?? null,
      },
    });
  };
  const lastLog = (all: Record<LogId, RepLog>, item: ChallengeItem) =>
    Object.values(all).findLast((l) => l.challengeId === challenge.id && l.itemId === item.id && l.date === date);
  const lastChunk = (item: ChallengeItem) => lastLog(logs, item)?.reps;

  return (
    <>
      <DayHero
        fraction={counted / goal}
        counted={counted}
        goal={goal}
        status={status}
        context={context}
        celebrate={celebration !== null && status === 'done'}
      />
      {belowHero}

      <ul className="card-list item-list">
        {challenge.items.map((item) => {
          const n = reps.get(item.id) ?? 0;
          const done = n >= item.target;
          const last = lastChunk(item);
          return (
            <li
              key={item.id}
              ref={(node) => {
                cards.current.set(item.id, node!);
                return () => void cards.current.delete(item.id);
              }}
              className="card item-card"
              data-done={done}
              tabIndex={-1}
            >
              <div className="item-head">
                <span className="item-tile">
                  <Icon name={done ? 'check' : 'dumbbell'} size={22} />
                </span>
                <div className="item-title">
                  <h2>{item.name}</h2>
                  <p className="item-sub">{done ? t.day.targetHit : t.day.toGo(item.target - n)}</p>
                </div>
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
