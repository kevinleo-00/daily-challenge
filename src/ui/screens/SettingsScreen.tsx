import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { type Backup, type BackupError, parseBackup } from '../../domain/backup';
import { type AppState, type Language, LANGUAGES, THEME_IDS } from '../../domain/types';
import { photoStore } from '../../store/photos';
import { useAppState, useDispatch } from '../../store/react';
import { exportBackup } from '../backupFile';
import { Icon } from '../components/Icon';
import { ConfirmSheet } from '../components/Sheet';
import { deviceLanguages, LANGUAGE_NAMES, type Messages, resolveLocale, useI18n } from '../i18n';

export function SettingsScreen({ onImported }: { onImported: () => Promise<void> }) {
  const state = useAppState();
  const dispatch = useDispatch();
  const { t } = useI18n();
  const { settings } = state;

  return (
    <>
      <header className="screen-header">
        <h1>{t.tabs.settings}</h1>
      </header>

      <section className="group">
        <h2 className="group-title">{t.settings.appearance}</h2>
        <div className="theme-picker" role="radiogroup" aria-label={t.settings.theme}>
          {THEME_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              className="theme-option"
              aria-checked={settings.theme === id}
              onClick={() => dispatch({ type: 'settings/update', patch: { theme: id } })}
            >
              <span className="theme-preview" data-theme={id} aria-hidden="true">
                <span className="theme-preview-window">
                  <span className="theme-preview-text">{t.settings.themePreview}</span>
                  <span className="theme-preview-gauge" />
                </span>
              </span>
              <span className="theme-name">{t.themes[id].label}</span>
              <span className="theme-description">{t.themes[id].description}</span>
            </button>
          ))}
        </div>
      </section>

      <LanguagePicker language={settings.language} />

      <Backup state={state} onImported={onImported} />

    </>
  );
}

function LanguagePicker({ language }: { language: Language }) {
  const dispatch = useDispatch();
  const { t } = useI18n();
  const device = resolveLocale('system', deviceLanguages());

  return (
    <section className="group">
      <h2 className="group-title">{t.settings.language}</h2>
      <div className="card choice-list" role="radiogroup" aria-label={t.settings.language}>
        {LANGUAGES.map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            className="choice"
            aria-checked={language === value}
            onClick={() => dispatch({ type: 'settings/update', patch: { language: value } })}
          >
            {/* Each language is named in its own script, tagged so it gets that language's glyphs. */}
            {value === 'system' ? (
              <>
                <span className="choice-label">{t.settings.automatic}</span>
                <span className="choice-detail" lang={device}>
                  {LANGUAGE_NAMES[device]}
                </span>
              </>
            ) : (
              <span className="choice-label" lang={value}>
                {LANGUAGE_NAMES[value]}
              </span>
            )}
            <Icon name="check" size={20} />
          </button>
        ))}
      </div>
    </section>
  );
}

const backupErrorText = (error: BackupError, t: Messages) =>
  error.kind === 'not-json' ? t.backup.notJson : t.backup.invalid(error.detail);

function Backup({ state, onImported }: { state: AppState; onImported: () => Promise<void> }) {
  const dispatch = useDispatch();
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ file: string; backup: Backup } | null>(null);
  const [message, setMessage] = useState<{ kind: 'error'; error: BackupError } | { kind: 'ok' } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);

  useEffect(() => {
    navigator.storage
      ?.persisted?.()
      .then(setPersisted)
      .catch(() => setPersisted(null));
  }, []);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    const result = parseBackup(await file.text());
    if (result.ok) {
      setMessage(null);
      setPending({ file: file.name, backup: result.backup });
    } else {
      setMessage({ kind: 'error', error: result.error });
    }
  };

  return (
    <section className="group">
      <h2 className="group-title">{t.backup.title}</h2>
      <div className="card stack">
        <p className="backup-note">
          {t.backup.note}
          {persisted === false && t.backup.evictionNote}
        </p>
        <button type="button" className="button secondary" onClick={() => void exportBackup(state)}>
          {t.backup.export}
        </button>
        <button type="button" className="button secondary" onClick={() => input.current?.click()}>
          {t.backup.import}
        </button>
        <input ref={input} type="file" accept="application/json,.json" hidden aria-label={t.backup.file} onChange={(e) => void onFile(e)} />
        {message?.kind === 'error' && (
          <p className="message error" role="alert">
            {backupErrorText(message.error, t)}
          </p>
        )}
        {message?.kind === 'ok' && (
          <p className="message ok" role="status">
            {t.backup.imported}
          </p>
        )}
      </div>

      {pending && (
        <ConfirmSheet
          title={t.backup.replaceTitle}
          message={t.backup.replaceMessage(pending.file)}
          confirmLabel={t.backup.replaceConfirm}
          onClose={() => setPending(null)}
          onConfirm={async () => {
            setPending(null);
            // Photos first: if storing them fails, the app state is left as it was.
            await photoStore.replaceAll(pending.backup.photos);
            dispatch({ type: 'state/replace', state: pending.backup.state });
            await onImported();
            setMessage({ kind: 'ok' });
          }}
        />
      )}
    </section>
  );
}
