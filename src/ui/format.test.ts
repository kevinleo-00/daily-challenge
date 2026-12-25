import { describe, expect, it } from 'vitest';
import { day } from '../domain/testing';
import { dateRange, dayLabel, shortDate } from './format';
import { i18n } from './i18n';

const today = day('2026-11-25'); // a Wednesday

describe('format', () => {
  it('names nearby days in the reader’s language', () => {
    expect(dayLabel(today, today, i18n('en'))).toBe('Today');
    expect(dayLabel(day('2026-11-24'), today, i18n('ja'))).toBe('昨日');
    expect(dayLabel(day('2026-11-26'), today, i18n('zh-Hant'))).toBe('明天');
    expect(dayLabel(today, today, i18n('ko'))).toBe('오늘');
    expect(dayLabel(today, today, i18n('zh-Hans'))).toBe('今天');
  });

  it('formats other days with the locale’s own date pattern', () => {
    expect(dayLabel(day('2026-11-20'), today, i18n('en'))).toBe('Fri, Nov 20');
    expect(dayLabel(day('2026-11-20'), today, i18n('ja'))).toBe('11月20日(金)');
    expect(dayLabel(day('2025-11-20'), today, i18n('en'))).toBe('Thu, Nov 20, 2025');
  });

  it('formats short dates per locale', () => {
    expect(shortDate(day('2026-11-20'), 'en')).toBe('Nov 20');
    expect(shortDate(day('2026-11-20'), 'zh-Hans')).toBe('11月20日');
    expect(shortDate(day('2026-11-20'), 'ko')).toBe('11월 20일');
  });

  it('formats a date range the way each locale writes one', () => {
    expect(dateRange(day('2026-12-01'), day('2027-02-13'), 'en')).toMatch(/^Dec 1, 2026\s–\sFeb 13, 2027$/);
    expect(dateRange(day('2026-12-01'), day('2026-12-20'), 'en')).toMatch(/^Dec 1\s–\s20, 2026$/);
    expect(dateRange(day('2026-12-01'), day('2026-12-20'), 'ja')).toContain('～');
  });
});
