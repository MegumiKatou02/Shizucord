export const VERSION = '2.0.0';

export const STORAGE_CONFIG = {
  version: VERSION,
  maxEmojisPerServer: 500,
  maxServers: 50,
  cleanupDays: 30
};

export const DISCORD_SIZES = [16, 32, 40, 48, 56, 64, 80, 96, 128];

export const SELECTORS = {
  emojiPicker: [
    '[class*="emojiPicker"]',
    '[data-list-id="emoji-picker-list"]',
    '[role="tabpanel"][aria-label*="emoji"]'
  ],
  categorySection: [
    '[class*="categorySection"]',
    '[class*="category"]',
    '[class*="section"]'
  ],
  headerLabel: [
    '[class*="headerLabel"]',
    '[class*="categoryHeader"]',
    'h3, h4',
    '[role="heading"]'
  ],
  emojiItem: [
    '[data-type="emoji"]',
    '[role="button"][aria-label*=":"]',
    'button[class*="emoji"]',
    '[class*="emojiItem"]'
  ],
  guildNav: [
    '[data-list-id="guildsnav"]',
    'nav[class*="guilds-"]'
  ]
};

export const UI_CONFIG = {
  buttonStyles: {
    tracking: {
      background: '#5865F2',
      color: 'white'
    },
    stopped: {
      background: '#ed4245',
      color: 'white'
    }
  },
  instructionTimeout: 7000,
  retryAttempts: 10,
  retryDelay: 2000
};

export const STORAGE_KEYS = {
  emojiData: 'emojiData',
  settings: 'settings'
};

export const SOURCE_TYPES = {
  tracked: 'tracked',
  manual: 'manual',
  migrated: 'migrated'
};

export const SERVER_IDS = {
  unknown: 'unknown_server',
  manual: 'manual_added'
};

export const ERROR_MESSAGES = {
  noEmoji: 'Không tìm thấy emoji nào. Vui lòng mở emoji picker và cuộn qua các emoji trước khi dừng tracking.',
  saveFailed: 'Có lỗi khi lưu dữ liệu emoji!',
  importFailed: 'File không hợp lệ!',
  noOldData: 'Không có dữ liệu cũ để xóa.'
};

export const SUCCESS_MESSAGES = {
  imported: '✅ Import thành công!',
  cleaned: (count) => `✅ Đã xóa ${count} server cũ!`,
  saved: (count, serverName) => `✅ Đã lưu ${count} emoji mới từ server "${serverName}"!`
}; 