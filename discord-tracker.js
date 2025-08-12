let isTracking = false;
let currentServerId = null;
let trackedEmojis = new Map();

// Core tracking functions
function createTrackButton() {
  const existingButton = document.getElementById('emoji-tracker-btn');
  if (existingButton) {
    existingButton.remove();
  }

  const button = document.createElement('button');
  button.id = 'emoji-tracker-btn';
  button.innerHTML = '📥 Track Emojis';
  button.style.cssText = `
    position: fixed;
    top: 10px;
    right: 10px;
    z-index: 10000;
    background: #5865F2;
    color: white;
    border: none;
    padding: 8px 12px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 12px;
  `;
  
  button.onclick = toggleTracking;
  document.body.appendChild(button);
}

async function toggleTracking() {
  if (!isTracking) {
    await startTracking();
  } else {
    await stopTracking();
  }
}

async function startTracking() {
  currentServerId = getCurrentServerId();
  if (!currentServerId) {
    showInstruction('⚠️ Vui lòng vào một server Discord trước!');
    return;
  }

  isTracking = true;
  trackedEmojis.clear();
  
  const button = document.getElementById('emoji-tracker-btn');
  button.innerHTML = '⏹️ Stop Tracking';
  button.style.background = '#ed4245';
  
  const serverName = getCurrentServerName();
  console.log(`Started tracking emojis for server: ${serverName} (ID: ${currentServerId})`);
  
  trackEmojisFromPicker();
  
  const observer = new MutationObserver(() => {
    if (isTracking) {
      trackEmojisFromPicker();
    }
  });
  
  observer.observe(document.body, { childList: true, subtree: true });
  
  showInstruction(`
    <strong>🎭 Tracking emoji từ server hiện tại!</strong><br>
    <strong>Server:</strong> ${serverName}<br><br>
    
    <strong>Hướng dẫn:</strong><br>
    1. Mở emoji picker (😀 button)<br>
    2. Cuộn đến section emoji của server<br>
    3. Đợi script tự động phát hiện và track<br>
    4. Nhấn "Stop Tracking" khi xong<br><br>
    
    <em>💡 Chỉ track emoji thuộc server này</em>
  `);
}

async function stopTracking() {
  isTracking = false;
  
  const button = document.getElementById('emoji-tracker-btn');
  button.innerHTML = '📥 Track Emojis';
  button.style.background = '#5865F2';
  
  await saveTrackedEmojis();
}

function trackEmojisFromPicker() {
  const currentServerName = getCurrentServerName().trim();
  console.log(`Looking for server: ${currentServerName}`);
  
  const emojiElements = document.querySelectorAll('[data-type="emoji"]');
  let newEmojisCount = 0;
  let serverEmojiFound = false;
  
  console.log(`Found ${emojiElements.length} total emoji elements`);
  
  emojiElements.forEach(emojiEl => {
    try {
      const imgEl = emojiEl.querySelector('img');
      if (!imgEl) return;
      
      const src = imgEl.src;
      const alt = imgEl.alt;
      
      if (src && src.includes('cdn.discordapp.com/emojis/') && 
          alt && alt.startsWith(':') && alt.endsWith(':')) {
        
        const belongsToCurrentServer = checkEmojiServer(emojiEl, currentServerName);
        
        if (belongsToCurrentServer) {
          serverEmojiFound = true;
          
          const emojiName = extractEmojiName(imgEl);
          if (!trackedEmojis.has(emojiName)) {
            const emojiData = processEmojiUrl(src);
            trackedEmojis.set(emojiName, emojiData);
            newEmojisCount++;
            
            console.log('Tracked server emoji:', emojiName, emojiData);
          }
        }
      }
    } catch (err) {
      console.error('Error tracking emoji:', err);
    }
  });
  
  if (!serverEmojiFound) {
    // showInstruction(`No emoji found for server "${currentServerName}". Make sure emoji picker is open and scrolled to server section.`);
  }
  
  console.log(`Tracked ${newEmojisCount} emoji from server "${currentServerName}"`);
  return newEmojisCount;
}

function checkEmojiServer(emojiElement, serverName) {
  const categorySection = emojiElement.closest('[class*="categorySection"]') || 
                         emojiElement.closest('[class*="category"]') ||
                         emojiElement.closest('[class*="section"]');
  
  if (categorySection) {
    const header = categorySection.querySelector('[class*="headerLabel"]') ||
                  categorySection.querySelector('[class*="categoryHeader"]') ||
                  categorySection.querySelector('h3, h4') ||
                  categorySection.previousElementSibling;
    
    if (header) {
      const headerText = header.textContent.trim();
      console.log('Found section header:', headerText);
      
      if (headerText === serverName || 
          headerText.includes(serverName) ||
          serverName.includes(headerText)) {
        return true;
      }
    }
  }
  
  if (!categorySection) {
    let currentElement = emojiElement;
    let searchDepth = 0;
    
    while (currentElement && searchDepth < 20) {
      currentElement = currentElement.previousElementSibling || 
                      currentElement.parentElement?.previousElementSibling;
      
      if (currentElement && currentElement.textContent) {
        const text = currentElement.textContent.trim();
        if (text === serverName || 
            text.includes(serverName) ||
            serverName.includes(text)) {
          console.log('Found server match via DOM traversal:', text);
          return true;
        }
      }
      searchDepth++;
    }
  }
  
  return false;
}

async function saveTrackedEmojis() {
  if (trackedEmojis.size === 0) {
    showInstruction('Không tìm thấy emoji nào. Vui lòng mở emoji picker và cuộn qua các emoji trước khi dừng tracking.');
    return;
  }

  try {
    const data = await initializeDataStructure();
    const serverName = getCurrentServerName();
    const serverId = currentServerId || 'unknown_' + Date.now();
    
    if (!data.servers[serverId]) {
      data.servers[serverId] = {
        name: serverName,
        emojis: {},
        lastUpdated: Date.now(),
        emojiCount: 0
      };
    }

    const server = data.servers[serverId];
    server.name = serverName;
    server.lastUpdated = Date.now();

    let newCount = 0;
    trackedEmojis.forEach((emojiData, emojiName) => {
      if (!server.emojis[emojiName]) {
        server.emojis[emojiName] = {
          ...emojiData,
          addedAt: Date.now(),
          source: 'tracked',
          serverId: serverId,
          serverName: serverName
        };
        server.emojiCount++;
        newCount++;
      }
    });

    enforceServerLimits(data);

    chrome.storage.local.set({ emojiData: data }, () => {
      const totalEmojis = trackedEmojis.size;
      showInstruction(`✅ Đã lưu ${newCount} emoji mới từ server "${serverName}"!\n📊 Tổng: ${totalEmojis} emoji`);
      
      console.log(`📈 Statistics: ${Object.keys(data.servers).length} servers, ${Object.values(data.servers).reduce((sum, s) => sum + s.emojiCount, 0)} total emojis`);
      
      trackedEmojis.clear();
    });
  } catch (error) {
    console.error('Error saving emoji data:', error);
    showInstruction('❌ Có lỗi khi lưu dữ liệu emoji!');
  }
}

function getCurrentServerId() {
  const url = window.location.pathname;
  const match = url.match(/\/channels\/(\d+)/);
  return match ? match[1] : null;
}

function getCurrentServerName() {
  const serverNameElement = document.querySelector('[data-list-id="guildsnav"] [class*="selected"]') ||
                           document.querySelector('nav[class*="guilds-"] [class*="selected"]');
  
  if (serverNameElement) {
    const value = serverNameElement.getAttribute('data-dnd-name');
    if (value) {
      return value.trim();
    }
  }
  
  const headerElement = document.querySelector('h1[class*="title"]');
  return headerElement ? headerElement.textContent.trim() : 'Unknown Server';
}

function showInstruction(message) {
  const existingNotification = document.getElementById('emoji-tracker-notification');
  if (existingNotification) {
    existingNotification.remove();
  }

  const notification = document.createElement('div');
  notification.id = 'emoji-tracker-notification';
  notification.innerHTML = message;
  notification.style.cssText = `
    position: fixed;
    top: 50px;
    right: 10px;
    z-index: 10000;
    background: #2f3136;
    color: white;
    padding: 12px;
    border-radius: 8px;
    max-width: 280px;
    font-size: 12px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  `;
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.opacity = '0';
    notification.style.transition = 'opacity 0.3s ease';
    setTimeout(() => notification.remove(), 300);
  }, 7000);
}

async function init() {
  createTrackButton();
  await cleanupOldData();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
} 