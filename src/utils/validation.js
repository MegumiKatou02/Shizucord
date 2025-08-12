export class Validation {
  static isValidUrl(url) {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  static isDiscordCdnUrl(url) {
    return url.includes('cdn.discordapp.com/emojis/');
  }

  static isValidEmojiName(name) {
    return /^[a-zA-Z0-9_]+$/.test(name);
  }

  static sanitizeEmojiName(name) {
    return name.replace(/[^a-zA-Z0-9_]/g, '_')
              .replace(/_+/g, '_')
              .replace(/^_|_$/g, '')
              .toLowerCase();
  }

  static isValidServerId(id) {
    return /^\d+$/.test(id);
  }

  static isValidServerName(name) {
    return name && name.trim().length > 0 && name.trim().length <= 100;
  }

  static sanitizeServerName(name) {
    return name.trim().slice(0, 100);
  }

  static isValidEmojiData(data) {
    return !!(
      data &&
      data.id &&
      data.name &&
      this.isValidUrl(data.previewUrl) &&
      this.isValidUrl(data.desktopUrl) &&
      this.isValidUrl(data.mobileUrl) &&
      this.isDiscordCdnUrl(data.previewUrl)
    );
  }

  static isValidStorageData(data) {
    return !!(
      data &&
      data.version &&
      typeof data.servers === 'object' &&
      typeof data.settings === 'object'
    );
  }

  static sanitizeStorageData(data) {
    const sanitized = {
      version: data.version,
      servers: {},
      settings: { ...data.settings }
    };

    Object.entries(data.servers || {}).forEach(([serverId, server]) => {
      if (this.isValidServerId(serverId) && server) {
        sanitized.servers[serverId] = {
          name: this.sanitizeServerName(server.name || 'Unknown Server'),
          emojis: {},
          lastUpdated: server.lastUpdated || Date.now(),
          emojiCount: 0
        };

        Object.entries(server.emojis || {}).forEach(([emojiName, emoji]) => {
          if (this.isValidEmojiData(emoji)) {
            const sanitizedName = this.sanitizeEmojiName(emojiName);
            sanitized.servers[serverId].emojis[sanitizedName] = {
              ...emoji,
              name: sanitizedName
            };
            sanitized.servers[serverId].emojiCount++;
          }
        });
      }
    });

    return sanitized;
  }

  static validateImportData(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      if (!this.isValidStorageData(data)) {
        throw new Error('Invalid data structure');
      }
      return this.sanitizeStorageData(data);
    } catch (error) {
      throw new Error(`Invalid import data: ${error.message}`);
    }
  }
} 