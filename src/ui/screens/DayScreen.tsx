import { dayNumber } from '../../domain/challenge';
import type { LocalDate } from '../../domain/types';
import { DayView } from '../components/DayView';
import { Icon } from '../components/Icon';
import { NoChallenge } from '../components/NoChallenge';
import { dayLabel } from '../format';
import { useI18n } from '../i18n';
import { href } from '../route';
import { useActiveChallenge } from '../useActiveChallenge';
import { useToday } from '../useToday';

/** One day of the active challenge, opened from the calendar, to review or fix its log. */
export function DayScreen({ date }: { date: LocalDate }) {
  const challenge = useActiveChallenge();
  const today = useToday();
  const i18n = useI18n();
  const { t } = i18n;
  const day = challenge && dayNumber(challenge, date);

  return (
    <>
      <header className="screen-header title-header">
        <a className="back-link" href={href({ name: 'calendar' })}>
          <Icon name="back" />
          {t.tabs.calendar}
        </a>
        {challenge && day && <p className="eyebrow">{t.today.dayOf(day, challenge.lengthDays)}</p>}
        <h1>{dayLabel(date, today, i18n)}</h1>
      </header>
      {!challenge ? (
        <NoChallenge />
      ) : day ? (
        <DayView challenge={challenge} date={date} day={day} today={today} context={{ kind: 'past' }} />
      ) : (
        <p className="empty">{t.calendar.notFound}</p>
      )}
    </>
  );
}
