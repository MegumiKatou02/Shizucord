chrome.runtime.onMessage.addListener(async (msg, sender, respond) => {
  if (msg.action === 'fetchEmoji') {
    try {
      const response = await fetch(msg.url);
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onloadend = () => {
        respond({ base64: reader.result });
      };
      reader.readAsDataURL(blob);
      return true;
    } catch (e) {
      respond({ error: e.message });
    }
  }
});
