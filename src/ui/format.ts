import { addDays, formatDate } from '../domain/dates';
import type { LocalDate, Locale } from '../domain/types';
import type { I18n } from './i18n';

export function dayLabel(date: LocalDate, today: LocalDate, { locale, t }: I18n): string {
  if (date === today) return t.dates.today;
  if (date === addDays(today, -1)) return t.dates.yesterday;
  if (date === addDays(today, 1)) return t.dates.tomorrow;
  const sameYear = date.slice(0, 4) === today.slice(0, 4);
  return formatDate(date, locale, { weekday: 'short', month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
}

export function shortDate(date: LocalDate, locale: Locale): string {
  return formatDate(date, locale, { month: 'short', day: 'numeric' });
}

/** A challenge's span the way the reader's locale writes a range, like "Dec 1 – 20, 2026". */
export function dateRange(start: LocalDate, end: LocalDate, locale: Locale): string {
  const format = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  return format.formatRange(utcDate(start), utcDate(end));
}

const utcDate = (date: LocalDate) => new Date(`${date}T00:00:00Z`);
