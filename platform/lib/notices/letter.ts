/**
 * The words of an email as a page a mail program can lay out. A plain message has no direction, so
 * many programs start an Arabic one at the wrong side; this says which side it starts from. It
 * holds nothing else: no picture, no colour, nothing fetched when it is opened. Pure: no server import.
 */
const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escaped = (text: string) => text.replace(/[&<>"']/g, (sign) => entities[sign]!);

export function letterOf(text: string, language: 'ar' | 'en'): string {
  const direction = language === 'ar' ? 'rtl' : 'ltr';
  const paragraphs = text
    .split(/\n{2,}/)
    .map((words) => words.trim())
    .filter(Boolean)
    .map((words) => {
      // A paragraph that is an address and nothing more: the link the platform adds itself.
      const address = /^https?:\/\/\S+$/.test(words) ? escaped(words) : null;
      return `<p>${address ? `<a href="${address}" dir="ltr">${address}</a>` : escaped(words).replaceAll('\n', '<br>')}</p>`;
    });
  return `<!doctype html><html lang="${language}" dir="${direction}"><head><meta charset="utf-8"></head><body dir="${direction}">${paragraphs.join('')}</body></html>`;
}
