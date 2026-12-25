import { parseLocalDate } from './dates';
import { parsePhotoKey, type PhotoKey } from './photo';
import {
  type AppState,
  type Challenge,
  type ChallengeId,
  type ChallengeItem,
  type ItemId,
  type Language,
  LANGUAGES,
  type LogId,
  type RepLog,
  type Settings,
  THEME_IDS,
  type ThemeId,
} from './types';

/** A rejected backup. `detail` names the offending field for developers, so it is not translated. */
export type InvalidBackup = { kind: 'invalid'; detail: string };
export type BackupError = { kind: 'not-json' } | InvalidBackup;

/** Each photo as a `data:image/...;base64,` URL. */
export type PhotoDataUrls = Record<PhotoKey, string>;
/** Everything on the phone: the app state, plus the photos that live in their own store. */
export interface Backup {
  state: AppState;
  photos: PhotoDataUrls;
}
export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: BackupError };

class Invalid extends Error {}

/** The backup file: the AppState's fields with `photos` alongside them. */
export function serializeBackup({ state, photos }: Backup): string {
  return JSON.stringify({ ...state, photos });
}

export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: { kind: 'not-json' } };
  }
  return guard(() => {
    const state = appState(raw);
    return { ok: true, backup: { state, photos: photos((raw as Record<string, unknown>).photos, state) } };
  });
}

/** Checks untrusted data (a backup file, a stored document) and rebuilds it as an AppState. */
export function validateAppState(raw: unknown): { ok: true; state: AppState } | { ok: false; error: InvalidBackup } {
  return guard(() => ({ ok: true, state: appState(raw) }));
}

function guard<T>(parse: () => T): T | { ok: false; error: InvalidBackup } {
  try {
    return parse();
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, error: { kind: 'invalid', detail: e.message } };
    throw e;
  }
}

function fail(path: string, expected: string): never {
  throw new Invalid(`${path} should be ${expected}.`);
}

function record(v: unknown, path: string): Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) fail(path, 'an object');
  return v as Record<string, unknown>;
}

function list(v: unknown, path: string): unknown[] {
  if (!Array.isArray(v)) fail(path, 'a list');
  return v;
}

function text(v: unknown, path: string): string {
  if (typeof v !== 'string') fail(path, 'text');
  return v;
}

function count(v: unknown, path: string): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1) fail(path, 'a whole number of 1 or more');
  return v;
}

function appState(raw: unknown): AppState {
  const r = record(raw, 'The file');
  if (r.version !== 1) fail('version', '1');

  const challenges: Record<ChallengeId, Challenge> = {};
  for (const [key, value] of Object.entries(record(r.challenges, 'challenges'))) {
    challenges[key as ChallengeId] = challenge(value, key, `challenges.${key}`);
  }

  // Rebuilt in file order, which is the order the chunks were logged.
  const logs: Record<LogId, RepLog> = {};
  for (const [key, value] of Object.entries(record(r.logs, 'logs'))) {
    const path = `logs.${key}`;
    const l = record(value, path);
    if (l.id !== key) fail(`${path}.id`, `"${key}"`);
    const owner = challenges[l.challengeId as ChallengeId] ?? fail(`${path}.challengeId`, 'a known challenge');
    if (!owner.items.some((item) => item.id === l.itemId)) fail(`${path}.itemId`, `an item of challenge "${owner.id}"`);
    logs[key as LogId] = {
      id: key as LogId,
      challengeId: owner.id,
      date: parseLocalDate(l.date) ?? fail(`${path}.date`, 'a date like 2026-01-31'),
      itemId: l.itemId as ItemId,
      reps: count(l.reps, `${path}.reps`),
    };
  }

  const active = r.activeChallengeId;
  if (active !== null && !challenges[active as ChallengeId]) fail('activeChallengeId', 'null or a known challenge');

  return { version: 1, challenges, logs, activeChallengeId: active as ChallengeId | null, settings: settings(r.settings) };
}

function challenge(raw: unknown, key: string, path: string): Challenge {
  const c = record(raw, path);
  if (c.id !== key) fail(`${path}.id`, `"${key}"`);
  const ids = new Set<string>();
  const items = list(c.items, `${path}.items`).map((value, i): ChallengeItem => {
    const ip = `${path}.items[${i}]`;
    const item = record(value, ip);
    const id = text(item.id, `${ip}.id`);
    if (ids.has(id)) fail(`${ip}.id`, 'unique within the challenge');
    ids.add(id);
    return { id: id as ItemId, name: text(item.name, `${ip}.name`), target: count(item.target, `${ip}.target`) };
  });
  if (items.length === 0) fail(`${path}.items`, 'a non-empty list');
  return {
    id: key as ChallengeId,
    name: text(c.name, `${path}.name`),
    startDate: parseLocalDate(c.startDate) ?? fail(`${path}.startDate`, 'a date like 2026-01-31'),
    lengthDays: count(c.lengthDays, `${path}.lengthDays`),
    items,
  };
}

const IMAGE_DATA_URL = /^data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/]+={0,2}$/;

function photos(raw: unknown, state: AppState): PhotoDataUrls {
  const result: PhotoDataUrls = {};
  for (const [key, value] of Object.entries(record(raw, 'photos'))) {
    const path = `photos.${key}`;
    const parsed = parsePhotoKey(key) ?? fail(path, 'keyed like "<challenge id>/2026-01-31"');
    if (!state.challenges[parsed.challengeId]) fail(path, 'for a known challenge');
    if (typeof value !== 'string' || !IMAGE_DATA_URL.test(value)) fail(path, 'an image as a base64 data URL');
    result[key as PhotoKey] = value;
  }
  return result;
}

function settings(raw: unknown): Settings {
  const s = record(raw, 'settings');
  return { theme: theme(s.theme), language: language(s.language) };
}

function theme(v: unknown): ThemeId {
  if (!THEME_IDS.includes(v as ThemeId)) fail('settings.theme', THEME_IDS.map((id) => `"${id}"`).join(' or '));
  return v as ThemeId;
}

function language(v: unknown): Language {
  if (!LANGUAGES.includes(v as Language)) fail('settings.language', LANGUAGES.map((id) => `"${id}"`).join(' or '));
  return v as Language;
}
