export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function jsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function safeImageDataUrl(url: string): string {
  if (!/^data:image\/(png|gif|jpeg|webp);base64,[A-Za-z0-9+/=]*$/.test(url)) {
    throw new Error('guide: 이미지 data URL 이 아님');
  }
  return url;
}
