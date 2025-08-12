function isMobileDevice() {
  return (window.innerWidth <= 768) || ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
}

async function copyImageToClipboard(emojiData) {
  try {
    const url = isMobileDevice() ? emojiData.mobile : emojiData.desktop;
    
    const response = await fetch(url);
    const blob = await response.blob();
    
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob
        })
      ]);
      return { success: true };
    } catch (clipboardErr) {
      console.log('Clipboard API failed:', clipboardErr);
      
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = 'emoji.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(downloadUrl);
      
      return { 
        success: false, 
        error: 'Không thể copy trực tiếp. Emoji đã được tải xuống, bạn có thể kéo thả file vào Messenger.'
      };
    }
  } catch (err) {
    return { 
      success: false, 
      error: 'Không thể tải emoji. Vui lòng kiểm tra lại URL hoặc kết nối mạng.'
    };
  }
}

function downloadFile(content, filename, type = 'application/json') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target.result);
    reader.onerror = e => reject(e);
    reader.readAsText(file);
  });
} 