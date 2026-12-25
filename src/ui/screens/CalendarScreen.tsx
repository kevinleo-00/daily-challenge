import { challengeDates, challengeSummary, dayStatuses, lastDay } from '../../domain/challenge';
import { addDays, daysBetween, formatDate, weekStart } from '../../domain/dates';
import { useAppState } from '../../store/react';
import { NoChallenge } from '../components/NoChallenge';
import { dateRange, shortDate } from '../format';
import { useI18n } from '../i18n';
import { href } from '../route';
import { useActiveChallenge } from '../useActiveChallenge';
import { useToday } from '../useToday';

export function CalendarScreen() {
  const challenge = useActiveChallenge();
  const { logs } = useAppState();
  const today = useToday();
  const { locale, t } = useI18n();

  if (!challenge) {
    return (
      <>
        <header className="screen-header">
          <h1>{t.tabs.calendar}</h1>
        </header>
        <NoChallenge />
      </>
    );
  }

  const statuses = dayStatuses(challenge, logs, today);
  const summary = challengeSummary(challenge, logs, today);
  const dates = challengeDates(challenge);
  // Weeks run Monday to Sunday, so day 1 sits under its weekday.
  const monday = weekStart(challenge.startDate);
  const lead = daysBetween(monday, challenge.startDate);
  const tiles = [
    [t.calendar.done, summary.done],
    [t.calendar.missed, summary.missed],
    [t.calendar.left, summary.left],
    [t.calendar.streak, summary.streak],
  ] as const;

  return (
    <>
      <header className="screen-header title-header">
        <h1>{t.tabs.calendar}</h1>
        <p className="subtitle">
          {challenge.name} · {dateRange(challenge.startDate, lastDay(challenge), locale)}
        </p>
      </header>

      <div className="tiles">
        {tiles.map(([label, value]) => (
          <div key={label} className="tile">
            <span className="tile-label">{label}</span>
            <span className="tile-value">{value}</span>
          </div>
        ))}
      </div>

      <section className="card calendar-card">
        <div className="overall">
          <span>{t.calendar.percent(summary.percent)}</span>
          <div className="bar" role="progressbar" aria-label={t.calendar.percent(summary.percent)} aria-valuenow={summary.percent} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${summary.percent}%` }} />
          </div>
        </div>
        <div className="weekdays" aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i}>{formatDate(addDays(monday, i), locale, { weekday: 'narrow' })}</span>
          ))}
        </div>
        <ol className="day-grid" aria-label={t.calendar.days}>
          {Array.from({ length: lead }, (_, i) => (
            <li key={`lead-${i}`} aria-hidden="true" />
          ))}
          {dates.map((date, i) => {
            const status = statuses[i]!;
            const label = t.calendar.cell(i + 1, shortDate(date, locale), t.status[status]);
            const className = date === today ? 'day-cell today' : 'day-cell';
            return (
              <li key={date}>
                {status === 'upcoming' ? (
                  <span className={className} data-status={status} aria-label={label}>
                    {i + 1}
                  </span>
                ) : (
                  <a className={className} data-status={status} aria-label={label} href={href({ name: 'day', date })}>
                    {i + 1}
                  </a>
                )}
              </li>
            );
          })}
        </ol>
        <ul className="legend" aria-hidden="true">
          {(['done', 'missed', 'in-progress', 'upcoming'] as const).map((status) => (
            <li key={status}>
              <span className="legend-swatch" data-status={status} />
              {t.status[status]}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
