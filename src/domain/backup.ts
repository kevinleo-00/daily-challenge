import { type AppState, type Language, LANGUAGES, type Settings, THEME_IDS, type ThemeId } from './types';

/** A rejected backup. `detail` names the offending field for developers, so it is not translated. */
export type InvalidBackup = { kind: 'invalid'; detail: string };
export type BackupError = { kind: 'not-json' } | InvalidBackup;
export type ParseResult = { ok: true; state: AppState } | { ok: false; error: BackupError };

class Invalid extends Error {}

export function serializeAppState(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function parseAppState(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: { kind: 'not-json' } };
  }
  return validateAppState(raw);
}

/** Checks untrusted data (a backup file, a stored document) and rebuilds it as an AppState. */
export function validateAppState(raw: unknown): { ok: true; state: AppState } | { ok: false; error: InvalidBackup } {
  try {
    return { ok: true, state: appState(raw) };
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

function appState(raw: unknown): AppState {
  const r = record(raw, 'The file');
  if (r.version !== 1) fail('version', '1');
  return { version: 1, settings: settings(r.settings) };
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
