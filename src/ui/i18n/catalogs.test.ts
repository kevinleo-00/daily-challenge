import { describe, expect, it } from 'vitest';
import { LOCALES } from '../../domain/types';
import { i18n } from '.';

/** Every leaf path of a catalog, like `day.toGo`, with arrays treated as leaves. */
function paths(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => paths(child, prefix ? `${prefix}.${key}` : key));
}

describe('message catalogs', () => {
  const english = paths(i18n('en').t).sort();

  it.each(LOCALES)('%s has exactly the keys of the English catalog', (locale) => {
    expect(paths(i18n(locale).t).sort()).toEqual(english);
  });

  it.each(LOCALES)('%s has every string the modernized screens show', (locale) => {
    const { t } = i18n(locale);
    const texts = [
      t.common.undo,
      t.day.toGo(40),
      t.day.targetHit,
      t.day.repsOf(300),
      t.today.heroLabel,
      t.today.streak(7),
      t.today.challengePercent(28),
      t.today.weekLabel,
      t.today.finishedStats(27, 24, 90),
      t.today.statDays,
      t.today.statLongest,
      t.today.statPercent,
      t.toast.logged(25, 'Push-ups'),
      t.toast.dayComplete,
      t.calendar.legend.done,
      t.calendar.legend.missed,
      t.calendar.legend.today,
      t.calendar.legend.upcoming,
      t.photos.emptyAction,
    ];
    for (const text of texts) {
      expect(text.trim()).not.toBe('');
      expect(text).not.toMatch(/undefined|NaN|—/);
    }
    expect(t.toast.logged(25, 'Push-ups')).toContain('25');
    expect(t.toast.logged(25, 'Push-ups')).toContain('Push-ups');
    expect(t.day.toGo(40)).toContain('40');
    for (const n of ['27', '24', '90']) expect(t.today.finishedStats(27, 24, 90)).toContain(n);
  });
});
