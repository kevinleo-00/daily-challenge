import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { type Backup, type BackupError, parseBackup } from '../../domain/backup';
import { lastDay } from '../../domain/challenge';
import { type AppState, type Challenge, type Language, LANGUAGES, THEME_IDS } from '../../domain/types';
import { photoStore } from '../../store/photos';
import { useAppState, useDispatch } from '../../store/react';
import { exportBackup } from '../backupFile';
import { Icon } from '../components/Icon';
import { ChallengeEditor } from '../components/ChallengeEditor';
import { ActionSheet, ConfirmSheet } from '../components/Sheet';
import { dateRange } from '../format';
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

      <Challenges state={state} />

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

function Challenges({ state }: { state: AppState }) {
  const dispatch = useDispatch();
  const { locale, t } = useI18n();
  const [selected, setSelected] = useState<Challenge | null>(null);
  const [editing, setEditing] = useState<Challenge | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Challenge | null>(null);
  const challenges = Object.values(state.challenges);

  return (
    <section className="group">
      <h2 className="group-title">{t.settings.challenges}</h2>
      {challenges.length > 0 && (
        <div className="card choice-list" role="radiogroup" aria-label={t.settings.challenges}>
          {challenges.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              className="choice two-line"
              aria-checked={state.activeChallengeId === c.id}
              onClick={() => setSelected(c)}
            >
              <span className="choice-label">
                <span className="choice-title">{c.name}</span>
                <span className="choice-detail">{t.settings.challengeDetail(dateRange(c.startDate, lastDay(c), locale), c.items.length)}</span>
              </span>
              <Icon name="check" size={20} />
            </button>
          ))}
        </div>
      )}
      <button type="button" className="button secondary new-challenge" onClick={() => setEditing('new')}>
        <Icon name="plus" size={20} />
        {t.settings.newChallenge}
      </button>

      {selected && (
        <ActionSheet
          title={selected.name}
          onClose={() => setSelected(null)}
          actions={[
            {
              label: t.settings.activate,
              icon: 'check',
              disabled: state.activeChallengeId === selected.id,
              onSelect: () => dispatch({ type: 'challenge/activate', id: selected.id }),
            },
            { label: t.settings.edit, icon: 'edit', onSelect: () => setEditing(selected) },
            { label: t.settings.delete, icon: 'trash', danger: true, onSelect: () => setDeleting(selected) },
          ]}
        />
      )}
      {editing && <ChallengeEditor {...(editing === 'new' ? {} : { challenge: editing })} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmSheet
          title={t.settings.deleteTitle}
          message={t.settings.deleteMessage(deleting.name)}
          confirmLabel={t.settings.delete}
          onClose={() => setDeleting(null)}
          onConfirm={() => {
            dispatch({ type: 'challenge/delete', id: deleting.id });
            void photoStore.removeChallenge(deleting.id);
            setDeleting(null);
          }}
        />
      )}
    </section>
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

const backupErrorText = (error: BackupError | { kind: 'restore-failed' }, t: Messages) =>
  error.kind === 'not-json' ? t.backup.notJson : error.kind === 'invalid' ? t.backup.invalid(error.detail) : t.backup.restoreFailed;

function Backup({ state, onImported }: { state: AppState; onImported: () => Promise<void> }) {
  const dispatch = useDispatch();
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ file: string; backup: Backup } | null>(null);
  const [message, setMessage] = useState<{ kind: 'error'; error: BackupError | { kind: 'restore-failed' } } | { kind: 'ok' } | null>(null);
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
          message={t.backup.replaceMessage(
            pending.file,
            Object.keys(pending.backup.state.challenges).length,
            Object.keys(pending.backup.photos).length,
          )}
          confirmLabel={t.backup.replaceConfirm}
          onClose={() => setPending(null)}
          onConfirm={async () => {
            setPending(null);
            // Photos first: if storing them fails, the app state is left as it was.
            try {
              await photoStore.replaceAll(pending.backup.photos);
            } catch {
              return setMessage({ kind: 'error', error: { kind: 'restore-failed' } });
            }
            dispatch({ type: 'state/replace', state: pending.backup.state });
            await onImported();
            setMessage({ kind: 'ok' });
          }}
        />
      )}
    </section>
  );
}
