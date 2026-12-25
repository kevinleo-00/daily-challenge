import type { Messages } from './en';

/** Traditional Chinese with Taiwan vocabulary and punctuation. */
export const zhHant: Messages = {
  common: {
    close: '關閉',
    cancel: '取消',
    save: '儲存',
    add: '新增',
  },
  dates: {
    today: '今天',
    yesterday: '昨天',
    tomorrow: '明天',
  },
  notices: {
    storageBlocked: '這個瀏覽器封鎖了儲存空間，訓練紀錄將無法儲存。使用私密瀏覽可能會造成這個狀況。',
    unreadable: (detail) => `無法讀取已儲存的資料，App 已重新開始。舊資料已另外保留。（${detail}）`,
  },
  tabs: {
    label: '主選單',
    settings: '設定',
  },
  settings: {
    appearance: '外觀',
    theme: '主題',
    themePreview: '臥推 60 × 8',
    language: '語言',
    automatic: '跟隨系統',
  },
  backup: {
    title: '備份',
    note: '你的資料只存在這支手機上。請不時匯出備份，並存放到「檔案」App 或 iCloud 雲碟。',
    evictionNote: '如果幾週都沒有使用這個 App，Safari 可能會清除這些資料。',
    export: '匯出備份（JSON）',
    import: '匯入備份…',
    file: '備份檔案',
    notJson: '這個檔案不是有效的 JSON。',
    invalid: (detail) => `不是有效的備份：${detail}`,
    replaceTitle: '要取代所有資料嗎？',
    replaceMessage: (file) => `要匯入「${file}」嗎？這會取代這支手機上的所有資料。`,
    replaceConfirm: '以備份取代',
    imported: '已匯入備份。',
  },
  themes: {
    classic: { label: '經典', description: '簡潔俐落，跟隨淺色或深色模式。' },
    pixel: { label: '像素', description: '復古 RPG 風格的像素視窗與字體。' },
  },
};
