import type { Messages } from './en';

export const zhHans: Messages = {
  common: {
    close: '关闭',
    cancel: '取消',
    save: '保存',
    add: '添加',
  },
  dates: {
    today: '今天',
    yesterday: '昨天',
    tomorrow: '明天',
  },
  notices: {
    storageBlocked: '此浏览器禁止了存储，训练记录将无法保存。无痕浏览可能会导致这种情况。',
    unreadable: (detail) => `无法读取已保存的数据，App 已重新开始。旧数据已另行保留。（${detail}）`,
  },
  tabs: {
    label: '主导航',
    settings: '设置',
  },
  settings: {
    appearance: '外观',
    theme: '主题',
    themePreview: '卧推 60 × 8',
    language: '语言',
    automatic: '跟随系统',
  },
  backup: {
    title: '备份',
    note: '你的数据只保存在这台手机上。请不时导出备份，并存放到“文件”App 或 iCloud 云盘。',
    evictionNote: '如果几周不使用本 App，Safari 可能会清除这些数据。',
    export: '导出备份（JSON）',
    import: '导入备份…',
    file: '备份文件',
    notJson: '这个文件不是有效的 JSON。',
    invalid: (detail) => `不是有效的备份：${detail}`,
    replaceTitle: '替换全部数据？',
    replaceMessage: (file) => `要导入“${file}”吗？这会替换这台手机上的所有数据。`,
    replaceConfirm: '用备份替换',
    imported: '备份已导入。',
  },
  themes: {
    classic: { label: '经典', description: '简洁清爽，跟随浅色或深色模式。' },
    pixel: { label: '像素', description: '复古 RPG 风格的像素窗口与字体。' },
  },
};
