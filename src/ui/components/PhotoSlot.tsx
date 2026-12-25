import { type ChangeEvent, useState } from 'react';
import { photoKey } from '../../domain/photo';
import type { Challenge, LocalDate } from '../../domain/types';
import { photoStore, usePhotoIndex, usePhotoUrl } from '../../store/photos';
import { useI18n } from '../i18n';
import { downscalePhoto } from '../photoFile';
import { Icon } from './Icon';

/** The day's progress photo: add one, or view, replace, or remove it. */
export function PhotoSlot({ challenge, date, day }: { challenge: Challenge; date: LocalDate; day: number }) {
  const { t } = useI18n();
  const key = photoKey(challenge.id, date);
  const has = usePhotoIndex().has(key);
  const url = usePhotoUrl(key);
  const [failed, setFailed] = useState(false);

  const onPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    try {
      await photoStore.put(key, await downscalePhoto(file));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  // `accept="image/*"` with no `capture` lets iOS offer both the camera and the photo library.
  const input = (
    <input type="file" accept="image/*" className="sr-only" aria-label={t.day.photoFile} onChange={(e) => void onPick(e)} />
  );

  return (
    <section className="card photo-slot">
      <h2 className="card-title">{t.day.photo}</h2>
      {has ? (
        <>
          <div className="photo-frame">{url && <img src={url} alt={t.day.photoAlt(day)} />}</div>
          <div className="photo-actions">
            <label className="button secondary small">
              <Icon name="camera" size={18} />
              {t.day.replacePhoto}
              {input}
            </label>
            <button type="button" className="button secondary small" onClick={() => void photoStore.remove(key)}>
              <Icon name="trash" size={18} />
              {t.day.removePhoto}
            </button>
          </div>
        </>
      ) : (
        <label className="photo-add">
          <Icon name="camera" size={28} />
          <span className="photo-add-title">{t.day.addPhoto}</span>
          <span className="photo-add-hint">{t.day.photoHint}</span>
          {input}
        </label>
      )}
      {failed && (
        <p className="message error" role="alert">
          {t.day.photoFailed}
        </p>
      )}
    </section>
  );
}
