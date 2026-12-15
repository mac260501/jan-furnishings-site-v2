/**
 * The one place a partner sign-up leaves the page: it opens WhatsApp to us with the details written out
 * (src/lib/whatsapp.ts). Nothing is stored or sent anywhere else.
 */
import { openWhatsapp, whatsappMessage, whatsappUrl } from './whatsapp';

export interface PartnerSignup {
  /** Required: at least 2 characters. */
  name: string;
  /** Required: the WhatsApp number as typed, at least 7 digits. */
  whatsapp: string;
  /** Optional. */
  company: string;
  /** Optional, not checked beyond what the visitor typed. */
  email: string;
  /** Optional: one of the "What you do" choices, or empty. */
  role: string;
  /** Optional: free notes. */
  notes: string;
}

/** The words of the message (partnerPage.join.whatsapp in src/content/site.ts). */
export interface PartnerWords { to: string; intro: string; name: string; tel: string; company: string; email: string; role: string; notes: string }

/** Whether WhatsApp opened (false when the browser blocked the new tab), and the link to open it by hand. */
export interface PartnerResult { opened: boolean; url: string }

export function partnerMessage(s: PartnerSignup, w: PartnerWords): string {
  return whatsappMessage(w.intro, [
    [w.name, s.name], [w.tel, s.whatsapp], [w.company, s.company], [w.email, s.email], [w.role, s.role], [w.notes, s.notes],
  ]);
}

/** Call straight from the submit, with nothing awaited before it (see openWhatsapp). */
export function submitPartner(signup: PartnerSignup, words: PartnerWords): PartnerResult {
  const url = whatsappUrl(words.to, partnerMessage(signup, words));
  return { opened: openWhatsapp(url), url };
}
