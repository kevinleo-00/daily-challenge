import type { RecentDay } from '../../domain/challenge';
import { formatDate } from '../../domain/dates';
import type { LocalDate } from '../../domain/types';
import { shortDate } from '../format';
import { useI18n } from '../i18n';
import { href } from '../route';

/** The last few challenge days as a row of dots: past days link to their day screen; today is the one already on screen. */
export function WeekStrip({ days, today }: { days: RecentDay[]; today: LocalDate }) {
  const { locale, t } = useI18n();
  return (
    <ol className="card week-strip" aria-label={t.today.weekLabel}>
      {days.map(({ date, day, status }) => {
        const isToday = date === today;
        const content = (
          <>
            <span className="week-weekday" aria-hidden="true">
              {formatDate(date, locale, { weekday: 'narrow' })}
            </span>
            <span className="week-dot" data-status={status} aria-hidden="true">
              {day}
            </span>
            <span className="sr-only">{t.calendar.cell(day, shortDate(date, locale), t.status[status])}</span>
          </>
        );
        return (
          <li key={date}>
            {isToday ? (
              <span className="week-day today" aria-current="date">
                {content}
              </span>
            ) : (
              <a className="week-day" href={href({ name: 'day', date })}>
                {content}
              </a>
            )}
          </li>
        );
      })}
    </ol>
  );
}
