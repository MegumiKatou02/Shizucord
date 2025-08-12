const emojiNameInput = document.getElementById('emojiName');
const emojiUrlInput = document.getElementById('emojiUrl');
const btnAdd = document.getElementById('btnAdd');
const emojiListDiv = document.getElementById('emoji-list');
const searchInput = document.getElementById('searchInput');
const emojiCountDiv = document.getElementById('emojiCount');

let allEmojis = {};
let allServers = {};
let currentFilter = 'all';

function updateEmojiCount(filtered = null) {
  const emojis = filtered || allEmojis;
  const count = Object.keys(emojis).length;
  const servers = Object.keys(allServers).length;
  
  let countText = `${count} emoji`;
  if (servers > 0) {
    countText += ` từ ${servers} server`;
  }
  
  if (currentFilter !== 'all') {
    const serverName = allServers[currentFilter]?.name || 'Unknown';
    countText += ` (${serverName})`;
  }
  
  emojiCountDiv.textContent = countText;
}

function renderEmojis(emojis) {
  emojiListDiv.innerHTML = '';
  
  if (Object.keys(emojis).length === 0) {
    emojiListDiv.innerHTML = '<div style="text-align: center; color: #666; padding: 20px;">Không có emoji nào</div>';
    return;
  }
  
  Object.entries(emojis).forEach(([name, data]) => {
    const div = document.createElement('div');
    div.className = 'emoji-item';
    
    const img = document.createElement('img');
    img.src = data.preview;
    img.alt = name;
    
    const nameSpan = document.createElement('span');
    nameSpan.textContent = name;
    
    if (data.serverName && currentFilter === 'all') {
      const serverSpan = document.createElement('small');
      serverSpan.textContent = ` (${data.serverName})`;
      serverSpan.style.color = '#666';
      nameSpan.appendChild(serverSpan);
    }
    
    const copyBtn = document.createElement('button');
    copyBtn.className = 'copy-btn';
    copyBtn.textContent = 'Copy';
    copyBtn.onclick = async (e) => {
      e.stopPropagation();
      const result = await copyImageToClipboard(data);
      
      if (result.success) {
        copyBtn.textContent = '✓';
        setTimeout(() => {
          copyBtn.textContent = 'Copy';
        }, 1000);
      } else {
        copyBtn.textContent = '×';
        setTimeout(() => {
          copyBtn.textContent = 'Copy';
        }, 1000);
        showError(result.error);
      }
    };
    
    div.appendChild(img);
    div.appendChild(nameSpan);
    div.appendChild(copyBtn);
    emojiListDiv.appendChild(div);
  });
  
  updateEmojiCount(emojis);
}

function loadEmojis() {
  chrome.storage.local.get(['emojiData'], (result) => {
    const data = result.emojiData;
    
    if (data && data.version === "2.0" && data.servers) {
      allServers = data.servers;
      allEmojis = {};
      
      Object.entries(data.servers).forEach(([serverId, server]) => {
        Object.entries(server.emojis || {}).forEach(([emojiName, emojiData]) => {
          allEmojis[emojiName] = {
            ...emojiData,
            serverId: serverId,
            serverName: server.name
          };
        });
      });
      
      updateServerFilter();
      
    } else {
      allEmojis = data || {};
      allServers = {};
    }
    
    renderEmojis(filterEmojis(searchInput.value));
  });
}

function updateServerFilter() {
  const serverFilter = document.getElementById('serverFilter');
  if (!serverFilter) return;
  
  serverFilter.innerHTML = '<option value="all">Tất cả servers</option>';
  
  Object.entries(allServers).forEach(([serverId, server]) => {
    const option = document.createElement('option');
    option.value = serverId;
    option.textContent = `${server.name} (${server.emojiCount || 0})`;
    serverFilter.appendChild(option);
  });
}

function filterEmojis(searchTerm) {
  const term = searchTerm.toLowerCase();
  let filteredEmojis = {};
  
  let sourceEmojis = allEmojis;
  if (currentFilter !== 'all') {
    sourceEmojis = {};
    Object.entries(allEmojis).forEach(([name, data]) => {
      if (data.serverId === currentFilter) {
        sourceEmojis[name] = data;
      }
    });
  }
  
  if (!term) {
    filteredEmojis = sourceEmojis;
  } else {
    Object.entries(sourceEmojis).forEach(([name, data]) => {
      if (name.toLowerCase().includes(term) || 
          (data.serverName && data.serverName.toLowerCase().includes(term))) {
        filteredEmojis[name] = data;
      }
    });
  }
  
  return filteredEmojis;
}

function showError(message) {
  const errorDiv = document.createElement('div');
  errorDiv.style.cssText = `
    position: fixed;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    background: #ff5555;
    color: white;
    padding: 8px 16px;
    border-radius: 4px;
    z-index: 1000;
    max-width: 90%;
    text-align: center;
  `;
  errorDiv.textContent = message;
  document.body.appendChild(errorDiv);
  
  setTimeout(() => {
    errorDiv.style.opacity = '0';
    errorDiv.style.transition = 'opacity 0.3s ease';
    setTimeout(() => document.body.removeChild(errorDiv), 300);
  }, 3000);
}

searchInput.addEventListener('input', (e) => {
  const filtered = filterEmojis(e.target.value);
  renderEmojis(filtered);
});

btnAdd.onclick = async () => {
  const name = emojiNameInput.value.trim();
  const url = emojiUrlInput.value.trim();
  
  if (!name || !url) {
    alert('Nhập đủ tên và URL!');
    return;
  }
  
  try {
    chrome.storage.local.get(['emojiData'], (result) => {
      let data = result.emojiData;
      
      if (!data || data.version !== "2.0") {
        data = {
          version: "2.0",
          servers: {},
          settings: {
            maxEmojisPerServer: 500,
            maxServers: 50,
            cleanupDays: 30
          }
        };
      }
      
      const manualServerId = 'manual_added';
      if (!data.servers[manualServerId]) {
        data.servers[manualServerId] = {
          name: 'Manually Added',
          emojis: {},
          lastUpdated: Date.now(),
          emojiCount: 0
        };
      }
      
      const baseUrl = url.replace(/size=\d+/, 'size=');
      const emojiData = {
        preview: baseUrl + '32',
        desktop: baseUrl + '64',
        mobile: baseUrl + '128',
        addedAt: Date.now(),
        source: 'manual',
        serverId: manualServerId,
        serverName: 'Manually Added'
      };
      
      data.servers[manualServerId].emojis[name] = emojiData;
      data.servers[manualServerId].emojiCount = Object.keys(data.servers[manualServerId].emojis).length;
      data.servers[manualServerId].lastUpdated = Date.now();
      
      chrome.storage.local.set({ emojiData: data }, () => {
        emojiNameInput.value = '';
        emojiUrlInput.value = '';
        loadEmojis();
        alert('✅ Đã thêm emoji thành công!');
      });
    });
  } catch (error) {
    alert('❌ Có lỗi khi thêm emoji!');
    console.error(error);
  }
};

searchInput.focus();

loadEmojis();
createControls();

function createControls() {
  const controlsHtml = `
    <div class="controls-section">
      <select id="serverFilter" style="width: 100%; margin-bottom: 5px; padding: 6px;">
        <option value="all">Tất cả servers</option>
      </select>
      
      <div class="action-buttons" style="display: flex; gap: 5px; margin-bottom: 10px;">
        <button id="btnExport" style="flex: 1; padding: 4px; font-size: 11px;">📤 Export</button>
        <button id="btnImport" style="flex: 1; padding: 4px; font-size: 11px;">📥 Import</button>
        <button id="btnCleanup" style="flex: 1; padding: 4px; font-size: 11px;">🧹 Cleanup</button>
      </div>
      <input type="file" id="fileImport" accept=".json" style="display: none;">
    </div>
  `;
  
  searchInput.insertAdjacentHTML('afterend', controlsHtml);
  
  document.getElementById('serverFilter').addEventListener('change', handleServerFilter);
  document.getElementById('btnExport').addEventListener('click', exportData);
  document.getElementById('btnImport').addEventListener('click', () => {
    document.getElementById('fileImport').click();
  });
  document.getElementById('fileImport').addEventListener('change', importData);
  document.getElementById('btnCleanup').addEventListener('click', cleanupData);
}

function handleServerFilter(e) {
  currentFilter = e.target.value;
  const filtered = filterEmojis(searchInput.value);
  renderEmojis(filtered);
}

async function exportData() {
  chrome.storage.local.get(['emojiData'], (result) => {
    const data = result.emojiData || {};
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `discord-emojis-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });
}

async function importData(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const importedData = JSON.parse(event.target.result);
      
      if (confirm('Import dữ liệu này sẽ ghi đè lên dữ liệu hiện tại. Bạn có chắc chắn?')) {
        chrome.storage.local.set({ emojiData: importedData }, () => {
          alert('✅ Import thành công!');
          loadEmojis();
        });
      }
    } catch (error) {
      alert('❌ File không hợp lệ!');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

async function cleanupData() {
  if (!confirm('Xóa dữ liệu cũ hơn 30 ngày?')) return;
  
  chrome.storage.local.get(['emojiData'], (result) => {
    const data = result.emojiData || { servers: {} };
    const cutoffTime = Date.now() - (30 * 24 * 60 * 60 * 1000);
    let cleaned = 0;
    
    Object.keys(data.servers).forEach(serverId => {
      const server = data.servers[serverId];
      if (server.lastUpdated < cutoffTime) {
        delete data.servers[serverId];
        cleaned++;
      }
    });
    
    if (cleaned > 0) {
      chrome.storage.local.set({ emojiData: data }, () => {
        alert(`✅ Đã xóa ${cleaned} server cũ!`);
        loadEmojis();
      });
    } else {
      alert('Không có dữ liệu cũ để xóa.');
    }
  });
}
