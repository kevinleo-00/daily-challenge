import { useEffect } from 'react';
import type { Notice } from '../store/store';
import { TabBar } from './components/TabBar';
import { ToastProvider } from './components/Toast';
import { type Messages, useI18n } from './i18n';
import { useRoute } from './route';
import { CalendarScreen } from './screens/CalendarScreen';
import { DayScreen } from './screens/DayScreen';
import { PhotosScreen } from './screens/PhotosScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { TodayScreen } from './screens/TodayScreen';

const noticeText = (notice: Notice, t: Messages) =>
  notice.kind === 'storage-blocked' ? t.notices.storageBlocked : t.notices.unreadable(notice.detail);

export function App({ notice, onImported }: { notice: Notice | null; onImported: () => Promise<void> }) {
  const route = useRoute();
  const { t } = useI18n();
  const key = route.name === 'day' ? `day-${route.date}` : route.name;

  useEffect(() => scrollTo(0, 0), [key]);

  return (
    <ToastProvider>
      <div className="app">
        <main className="screen" key={key}>
          {notice && (
            <p className="message error" role="alert">
              {noticeText(notice, t)}
            </p>
          )}
          {route.name === 'today' && <TodayScreen />}
          {route.name === 'calendar' && <CalendarScreen />}
          {route.name === 'day' && <DayScreen date={route.date} />}
          {route.name === 'photos' && <PhotosScreen />}
          {route.name === 'settings' && <SettingsScreen onImported={onImported} />}
        </main>
        <div className="dock">
          <TabBar route={route} />
        </div>
      </div>
    </ToastProvider>
  );
}
