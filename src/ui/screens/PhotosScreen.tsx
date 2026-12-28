import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { challengeDates } from '../../domain/challenge';
import { photoKey, type PhotoKey } from '../../domain/photo';
import type { LocalDate } from '../../domain/types';
import { usePhotoIndex, usePhotoUrl } from '../../store/photos';
import { EmptyState } from '../components/EmptyState';
import { Icon } from '../components/Icon';
import { useModal } from '../components/modal';
import { shortDate } from '../format';
import { useI18n } from '../i18n';
import { href } from '../route';
import { useActiveChallenge } from '../useActiveChallenge';

interface Photo {
  key: PhotoKey;
  date: LocalDate;
  day: number;
}

export function PhotosScreen() {
  const challenge = useActiveChallenge();
  const index = usePhotoIndex();
  const { locale, t } = useI18n();
  const [viewing, setViewing] = useState<number | null>(null);
  const [comparing, setComparing] = useState(false);
  // Picks are held by key: the photo objects below are rebuilt on every render.
  const [picked, setPicked] = useState<PhotoKey[]>([]);

  const photos: Photo[] = challenge
    ? challengeDates(challenge).flatMap((date, i) => {
        const key = photoKey(challenge.id, date);
        return index.has(key) ? [{ key, date, day: i + 1 }] : [];
      })
    : [];

  const toggleCompare = () => {
    setComparing(!comparing);
    setPicked([]);
  };
  const tap = (photo: Photo, i: number) => {
    if (!comparing) return setViewing(i);
    setPicked(picked.includes(photo.key) ? picked.filter((key) => key !== photo.key) : [...picked, photo.key].slice(-2));
  };
  const [first, second] = photos.filter((photo) => picked.includes(photo.key));

  return (
    <>
      <header className="screen-header">
        <h1>{t.tabs.photos}</h1>
        {photos.length >= 2 && (
          <button type="button" className="button small secondary" aria-pressed={comparing} onClick={toggleCompare}>
            {comparing ? t.photos.doneComparing : (
              <>
                <Icon name="compare" size={18} />
                {t.photos.compare}
              </>
            )}
          </button>
        )}
      </header>

      {photos.length === 0 ? (
        <EmptyState
          icon="camera"
          title={t.photos.emptyTitle}
          body={t.photos.emptyBody}
          action={
            <a className="button" href={href({ name: 'today' })}>
              {t.photos.emptyAction}
            </a>
          }
        />
      ) : (
        <>
          {comparing && <p className="group-note compare-hint">{t.photos.pickTwo}</p>}
          <ul className="photo-grid">
            {photos.map((photo, i) => (
              <li key={photo.key}>
                <button
                  type="button"
                  className="photo-thumb"
                  aria-label={t.photos.open(photo.day, shortDate(photo.date, locale))}
                  aria-pressed={comparing ? picked.includes(photo.key) : undefined}
                  onClick={() => tap(photo, i)}
                >
                  <PhotoImage photoKey={photo.key} alt="" lazy />
                  <span className="photo-caption">{t.photos.day(photo.day)}</span>
                  {comparing && picked.includes(photo.key) && (
                    <span className="photo-picked">
                      <Icon name="check" size={18} />
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {viewing !== null && photos[viewing] && (
        <PhotoViewer photos={photos} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} />
      )}
      {first && second && (
        <Overlay title={t.photos.compareTitle(first.day, second.day)} onClose={() => setPicked([])}>
          <div className="compare">
            {[first, second].map((photo) => (
              <figure key={photo.key}>
                <PhotoImage photoKey={photo.key} alt={t.day.photoAlt(photo.day)} />
                <figcaption>
                  {t.photos.day(photo.day)} · {shortDate(photo.date, locale)}
                </figcaption>
              </figure>
            ))}
          </div>
        </Overlay>
      )}
    </>
  );
}

function PhotoImage({ photoKey: key, alt, lazy = false }: { photoKey: PhotoKey; alt: string; lazy?: boolean }) {
  const url = usePhotoUrl(key);
  return url ? <img src={url} alt={alt} loading={lazy ? 'lazy' : 'eager'} decoding="async" /> : <span className="photo-loading" />;
}

/** Full screen, one photo at a time: swipe, tap the arrows, or use the arrow keys to step between days. */
function PhotoViewer({ photos, index, onIndex, onClose }: { photos: Photo[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const { locale, t } = useI18n();
  const photo = photos[index]!;
  const swipeFrom = useRef<number | null>(null);
  const step = (by: number) => {
    const next = index + by;
    if (next >= 0 && next < photos.length) onIndex(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1);
      if (e.key === 'ArrowRight' && index < photos.length - 1) onIndex(index + 1);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [index, photos.length, onIndex]);

  const onPointerUp = (e: PointerEvent) => {
    if (swipeFrom.current === null) return;
    const dx = e.clientX - swipeFrom.current;
    swipeFrom.current = null;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
  };

  return (
    <Overlay
      title={`${t.photos.day(photo.day)} · ${shortDate(photo.date, locale)}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="icon-button" aria-label={t.photos.previous} disabled={index === 0} onClick={() => step(-1)}>
            <Icon name="back" size={26} />
          </button>
          <span className="viewer-count">
            {index + 1} / {photos.length}
          </span>
          <button type="button" className="icon-button" aria-label={t.photos.next} disabled={index === photos.length - 1} onClick={() => step(1)}>
            <Icon name="forward" size={26} />
          </button>
        </>
      }
    >
      <div
        className="viewer-stage"
        onPointerDown={(e) => (swipeFrom.current = e.clientX)}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipeFrom.current = null)}
      >
        <PhotoImage key={photo.key} photoKey={photo.key} alt={t.day.photoAlt(photo.day)} />
      </div>
    </Overlay>
  );
}

/** A full-screen modal dialog: the rest of the page is inert while it is open, like a sheet. */
function Overlay({ title, onClose, footer, children }: { title: string; onClose: () => void; footer?: ReactNode; children: ReactNode }) {
  const { t } = useI18n();
  const layer = useRef<HTMLDivElement>(null);
  useModal({ layer, onClose });
  return createPortal(
    <div ref={layer} className="viewer" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
      <div className="viewer-bar">
        <h2>{title}</h2>
        <button type="button" className="icon-button" aria-label={t.common.close} onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      {children}
      {footer && <div className="viewer-bar viewer-footer">{footer}</div>}
    </div>,
    document.body,
  );
}
