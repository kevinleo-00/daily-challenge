import type { DayStatus } from '../../domain/challenge';
import { useI18n } from '../i18n';
import { Icon } from './Icon';
import { Ring } from './Ring';

/** Today adds the streak and the challenge percent; a past day shows only its own progress. */
export type DayHeroContext = { kind: 'today'; streak: number; challengePercent: number } | { kind: 'past' };

/** The bold card at the top of a day: progress ring, rep numerals, what is left, and on Today the streak. */
export function DayHero({
  fraction,
  counted,
  goal,
  status,
  context,
  celebrate = false,
}: {
  /** 0 to 1, each item counted up to its target. */
  fraction: number;
  counted: number;
  goal: number;
  status: DayStatus;
  context: DayHeroContext;
  /** The day was just completed here: pulse the ring and burst a check over it, once. */
  celebrate?: boolean;
}) {
  const { t } = useI18n();
  const today = context.kind === 'today';
  const note = status === 'upcoming' ? t.day.notYet : status === 'done' ? t.day.complete : t.day.toGo(goal - counted);
  return (
    <section className="card day-hero" aria-label={t.day.progress} data-celebrate={celebrate || undefined}>
      <Ring fraction={fraction} label={t.day.progress} caption={today ? t.today.heroLabel : undefined} />
      {celebrate && (
        <span className="hero-burst" aria-hidden="true">
          <Icon name="check" size={40} />
        </span>
      )}
      <div className="day-hero-text">
        <span className="status-pill" data-status={status}>
          {t.status[status]}
        </span>
        <p className="day-hero-reps">
          {/* The goal's digits, hidden, hold the numeral's width as the count grows. */}
          <strong data-room={String(goal).replace(/\d/g, '0')}>
            <span>{counted}</span>
          </strong>{' '}
          <span>{t.day.repsOf(goal)}</span>
        </p>
        {/* Room for the day-complete message too, so finishing the day does not grow the card. */}
        <p className="day-hero-note" data-room={t.day.complete}>
          <span>{note}</span>
        </p>
        {today && (
          <p className="day-hero-pills">
            <span className="hero-pill">{t.today.streak(context.streak)}</span>
            <span className="hero-pill">{t.today.challengePercent(context.challengePercent)}</span>
          </p>
        )}
      </div>
    </section>
  );
}
