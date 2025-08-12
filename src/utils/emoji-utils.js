const DISCORD_SIZES = [16, 32, 40, 48, 56, 64, 80, 96, 128];

function getClosestSize(targetSize) {
  return DISCORD_SIZES.reduce((prev, curr) => {
    return Math.abs(curr - targetSize) < Math.abs(prev - targetSize) ? curr : prev;
  });
}

function processEmojiUrl(url) {
  const baseUrl = url.replace(/size=\d+/, 'size=');
  const isAnimated = url.includes('.gif');
  const extension = isAnimated ? 'gif' : 'png';
  
  return {
    preview: baseUrl + '32' + (isAnimated ? '&quality=lossless' : ''),
    desktop: baseUrl + '64' + (isAnimated ? '&quality=lossless' : ''),
    mobile: baseUrl + '128' + (isAnimated ? '&quality=lossless' : ''),
    isAnimated
  };
}

function extractEmojiName(element) {
  const alt = element.alt || element.getAttribute('aria-label') || '';
  
  if (alt.startsWith(':') && alt.endsWith(':')) {
    return alt.slice(1, -1);
  }
  
  if (alt.includes(':')) {
    const match = alt.match(/:([^:]+):/);
    if (match) return match[1];
  }
  
  return `unknown_emoji_${Date.now()}`;
} 