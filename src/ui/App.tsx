import { useEffect } from 'react';
import type { Notice } from '../store/store';
import { TabBar } from './components/TabBar';
import { type Messages, useI18n } from './i18n';
import { useRoute } from './route';
import { SettingsScreen } from './screens/SettingsScreen';

const noticeText = (notice: Notice, t: Messages) =>
  notice.kind === 'storage-blocked' ? t.notices.storageBlocked : t.notices.unreadable(notice.detail);

export function App({ notice, onImported }: { notice: Notice | null; onImported: () => Promise<void> }) {
  const route = useRoute();
  const { t } = useI18n();
  const key = route.name;

  useEffect(() => scrollTo(0, 0), [key]);

  return (
    <div className="app">
      <main className="screen" key={key}>
        {notice && (
          <p className="message error" role="alert">
            {noticeText(notice, t)}
          </p>
        )}
        {route.name === 'settings' && <SettingsScreen onImported={onImported} />}
      </main>
      <div className="dock">
        <TabBar route={route} />
      </div>
    </div>
  );
}
