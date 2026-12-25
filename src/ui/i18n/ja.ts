import type { Messages } from './en';

export const ja: Messages = {
  common: {
    close: '閉じる',
    cancel: 'キャンセル',
    save: '保存',
    add: '追加',
  },
  dates: {
    today: '今日',
    yesterday: '昨日',
    tomorrow: '明日',
  },
  notices: {
    storageBlocked:
      'このブラウザではストレージがブロックされているため、ワークアウトは保存されません。プライベートブラウズが原因の場合があります。',
    unreadable: (detail) =>
      `保存データを読み込めなかったため、新しい状態で起動しました。以前のデータは別に保管してあります。（${detail}）`,
  },
  tabs: {
    label: 'メイン',
    settings: '設定',
  },
  settings: {
    appearance: '外観',
    theme: 'テーマ',
    themePreview: 'ベンチ 60 × 8',
    language: '言語',
    automatic: '端末の設定に従う',
  },
  backup: {
    title: 'バックアップ',
    note: 'データはこの端末にだけ保存されます。ときどきバックアップを書き出して、「ファイル」アプリやiCloud Driveに保管してください。',
    evictionNote: '数週間使わないと、Safariがデータを消去することがあります。',
    export: 'バックアップを書き出す（JSON）',
    import: 'バックアップを読み込む…',
    file: 'バックアップファイル',
    notJson: 'このファイルは有効なJSONではありません。',
    invalid: (detail) => `有効なバックアップではありません：${detail}`,
    replaceTitle: 'すべてのデータを置き換えますか？',
    replaceMessage: (file) => `「${file}」を読み込みますか？この端末のデータはすべて置き換えられます。`,
    replaceConfirm: 'バックアップで置き換える',
    imported: 'バックアップを読み込みました。',
  },
  themes: {
    classic: { label: 'クラシック', description: 'シンプルで見やすいデザイン。ライト／ダークモードに対応。' },
    pixel: { label: 'ピクセル', description: 'ドット絵のウィンドウと文字で、レトロRPG風に。' },
  },
};
