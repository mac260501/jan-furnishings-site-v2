/**
 * WhatsApp with a message already written. Both forms send this way (Mohammad, 14 December 2026): the visitor's
 * WhatsApp opens on a chat with us, the message filled in, and nothing reaches us until they press send.
 */

/** wa.me link to `to` (https://wa.me/<number>) with `text` written in. */
export const whatsappUrl = (to: string, text: string) => `${to}?text=${encodeURIComponent(text)}`;

/** The message: the opening line, a blank line, then "Label: value" for every value given (empty ones left out). */
export function whatsappMessage(intro: string, lines: readonly (readonly [string, string])[]) {
  const body = lines.filter(([, v]) => v.trim()).map(([k, v]) => `${k}: ${v.trim()}`);
  return [intro, '', ...body].join('\n');
}

/**
 * Open WhatsApp in a new tab (on phones the app takes over). Call it straight from the click or submit, with no
 * waiting first, or the browser treats it as a popup and blocks it. Returns false if it was blocked; the forms
 * then show the link to open it by hand.
 */
export function openWhatsapp(url: string): boolean {
  const tab = window.open(url, '_blank');
  if (!tab) return false;
  tab.opener = null;
  return true;
}
