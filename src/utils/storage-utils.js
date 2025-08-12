const MAX_EMOJIS_PER_SERVER = 500;
const MAX_SERVERS = 50;
const DATA_CLEANUP_DAYS = 30;

const DATA_STRUCTURE = {
  version: "2.0",
  servers: {
    // serverId: {
    //   name: "Server Name", 
    //   emojis: { emojiName: emojiData },
    //   lastUpdated: timestamp,
    //   emojiCount: number
    // }
  },
  settings: {
    maxEmojisPerServer: MAX_EMOJIS_PER_SERVER,
    maxServers: MAX_SERVERS,
    cleanupDays: DATA_CLEANUP_DAYS
  }
};

async function initializeDataStructure() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['emojiData'], (result) => {
      if (result.emojiData && result.emojiData.version === "2.0") {
        resolve(result.emojiData);
      } else {
        migrateOldData(result, resolve);
      }
    });
  });
}

function migrateOldData(oldData, callback) {
  console.log('Migrating old data to new structure...');
  
  const newData = JSON.parse(JSON.stringify(DATA_STRUCTURE));
  
  if (oldData && Object.keys(oldData).length > 0) {
    const unknownServerId = 'unknown_server';
    newData.servers[unknownServerId] = {
      name: 'Unknown Server (Migrated)',
      emojis: {},
      lastUpdated: Date.now(),
      emojiCount: 0
    };

    Object.entries(oldData).forEach(([key, value]) => {
      if (key !== 'emojiData' && value.preview) {
        newData.servers[unknownServerId].emojis[key] = {
          ...value,
          addedAt: Date.now(),
          source: 'migrated'
        };
        newData.servers[unknownServerId].emojiCount++;
      }
    });
  }

  chrome.storage.local.set({ emojiData: newData }, () => {
    callback(newData);
  });
}

async function cleanupOldData() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['emojiData'], (result) => {
      if (!result.emojiData) {
        resolve();
        return;
      }

      const data = result.emojiData;
      const cutoffTime = Date.now() - (data.settings.cleanupDays * 24 * 60 * 60 * 1000);
      let cleaned = false;

      Object.keys(data.servers).forEach(serverId => {
        const server = data.servers[serverId];
        if (server.lastUpdated < cutoffTime) {
          delete data.servers[serverId];
          cleaned = true;
        }
      });

      if (cleaned) {
        chrome.storage.local.set({ emojiData: data }, () => {
          resolve();
        });
      } else {
        resolve();
      }
    });
  });
}

function enforceServerLimits(data) {
  const serverIds = Object.keys(data.servers);
  
  if (serverIds.length > data.settings.maxServers) {
    const sortedServers = serverIds
      .map(id => ({ id, lastUpdated: data.servers[id].lastUpdated }))
      .sort((a, b) => a.lastUpdated - b.lastUpdated);

    const serversToRemove = sortedServers.slice(0, serverIds.length - data.settings.maxServers);
    serversToRemove.forEach(server => {
      delete data.servers[server.id];
    });
  }

  serverIds.forEach(serverId => {
    const server = data.servers[serverId];
    if (server) {
      const emojiNames = Object.keys(server.emojis);
      
      if (emojiNames.length > data.settings.maxEmojisPerServer) {
        const sortedEmojis = emojiNames
          .map(name => ({ name, addedAt: server.emojis[name].addedAt || 0 }))
          .sort((a, b) => a.addedAt - b.addedAt);

        const emojisToRemove = sortedEmojis.slice(0, emojiNames.length - data.settings.maxEmojisPerServer);
        emojisToRemove.forEach(emoji => {
          delete server.emojis[emoji.name];
          server.emojiCount--;
        });
      }
    }
  });
} 