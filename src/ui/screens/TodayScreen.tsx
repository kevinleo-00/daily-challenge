import { useState } from 'react';
import { challengeSummary, challengeTiming, longestStreak, recentDays } from '../../domain/challenge';
import type { Challenge, LocalDate, LogId, RepLog } from '../../domain/types';
import { useAppState } from '../../store/react';
import { ChallengeEditor } from '../components/ChallengeEditor';
import type { DayHeroContext } from '../components/DayHero';
import { DayView } from '../components/DayView';
import { Icon } from '../components/Icon';
import { NoChallenge } from '../components/NoChallenge';
import { WeekStrip } from '../components/WeekStrip';
import { useI18n } from '../i18n';
import { href } from '../route';
import { useActiveChallenge } from '../useActiveChallenge';
import { useToday } from '../useToday';

export function TodayScreen() {
  const challenge = useActiveChallenge();
  const today = useToday();
  const { logs } = useAppState();
  const { t } = useI18n();

  if (!challenge) {
    return (
      <>
        <header className="screen-header">
          <h1>{t.tabs.today}</h1>
        </header>
        <NoChallenge />
      </>
    );
  }

  const timing = challengeTiming(challenge, today);
  const eyebrow =
    timing.kind === 'during'
      ? t.today.dayOf(timing.day, challenge.lengthDays)
      : timing.kind === 'before'
        ? t.today.startsIn(timing.startsIn)
        : t.today.finished;

  return (
    <>
      <header className="screen-header title-header">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{challenge.name}</h1>
      </header>
      {timing.kind === 'during' && (
        <DayView
          challenge={challenge}
          date={today}
          day={timing.day}
          today={today}
          context={todayContext(challenge, logs, today)}
          belowHero={<WeekStrip days={recentDays(challenge, logs, today)} today={today} />}
        />
      )}
      {/* Before the start, the hero shows day 1, which is not today, so it leaves out the Today extras. */}
      {timing.kind === 'before' && <DayView challenge={challenge} date={challenge.startDate} day={1} today={today} context={{ kind: 'past' }} />}
      {timing.kind === 'after' && <Finished challenge={challenge} today={today} />}
    </>
  );
}

function todayContext(challenge: Challenge, logs: Record<LogId, RepLog>, today: LocalDate): DayHeroContext {
  const { streak, percent } = challengeSummary(challenge, logs, today);
  return { kind: 'today', streak, challengePercent: percent };
}

function Finished({ challenge, today }: { challenge: Challenge; today: LocalDate }) {
  const { logs } = useAppState();
  const { t } = useI18n();
  const [creating, setCreating] = useState(false);
  const summary = challengeSummary(challenge, logs, today);
  const longest = longestStreak(challenge, logs, today);
  const complete = summary.missed === 0;
  const stats = [
    { label: t.today.statDays, value: String(summary.done) },
    { label: t.today.statLongest, value: String(longest) },
    { label: t.today.statPercent, value: `${summary.percent}%` },
  ];
  return (
    <section className="card finished stack">
      <span className="finished-icon" data-complete={complete}>
        <Icon name={complete ? 'check' : 'flame'} size={30} />
      </span>
      <h2 className="finished-title">{complete ? t.today.completeTitle : t.today.overTitle}</h2>
      <p className="muted">{t.today.finishedBody(summary.done, challenge.lengthDays)}</p>
      <p className="sr-only">{t.today.finishedStats(summary.done, longest, summary.percent)}</p>
      <div className="finished-stats" aria-hidden="true">
        {stats.map(({ label, value }) => (
          <div key={label} className="finished-stat">
            <span className="finished-stat-label">{label}</span>
            <span className="finished-stat-value">{value}</span>
          </div>
        ))}
      </div>
      <a className="button secondary" href={href({ name: 'calendar' })}>
        {t.today.seeCalendar}
      </a>
      <button type="button" className="button" onClick={() => setCreating(true)}>
        {t.today.startAnother}
      </button>
      {creating && <ChallengeEditor onClose={() => setCreating(false)} />}
    </section>
  );
}
