import type { Messages } from './en';

export const ko: Messages = {
  common: {
    close: '닫기',
    cancel: '취소',
    save: '저장',
    add: '추가',
  },
  dates: {
    today: '오늘',
    yesterday: '어제',
    tomorrow: '내일',
  },
  notices: {
    storageBlocked: '이 브라우저에서 저장 공간이 차단되어 운동 기록이 저장되지 않습니다. 개인 정보 보호 브라우징이 원인일 수 있습니다.',
    unreadable: (detail) => `저장된 데이터를 읽을 수 없어 새로 시작했습니다. 이전 데이터는 따로 보관해 두었습니다. (${detail})`,
  },
  tabs: {
    label: '메인',
    settings: '설정',
  },
  settings: {
    appearance: '화면',
    theme: '테마',
    themePreview: '벤치 60 × 8',
    language: '언어',
    automatic: '기기 설정 따르기',
  },
  backup: {
    title: '백업',
    note: '데이터는 이 기기에만 저장됩니다. 가끔 백업을 내보내서 파일 앱이나 iCloud Drive에 보관하세요.',
    evictionNote: ' 몇 주 동안 앱을 사용하지 않으면 Safari가 데이터를 지울 수 있습니다.',
    export: '백업 내보내기(JSON)',
    import: '백업 가져오기…',
    file: '백업 파일',
    notJson: '올바른 JSON 파일이 아닙니다.',
    invalid: (detail) => `올바른 백업 파일이 아닙니다: ${detail}`,
    replaceTitle: '모든 데이터를 바꿀까요?',
    replaceMessage: (file) => `'${file}'을(를) 가져올까요? 이 기기의 모든 데이터가 대체됩니다.`,
    replaceConfirm: '백업으로 바꾸기',
    imported: '백업을 가져왔습니다.',
  },
  themes: {
    classic: { label: '클래식', description: '깔끔하고 단순한 디자인. 라이트 또는 다크 모드를 따릅니다.' },
    pixel: { label: '픽셀', description: '픽셀 창과 글꼴로 꾸민 레트로 RPG 스타일.' },
  },
};
