/**
 * The one place a partner sign-up leaves the page.
 *
 * NOT WIRED YET. Where sign-ups are delivered (email, WhatsApp, a sheet, a CRM, a Netlify function) is
 * Mohammad's decision. Until then this resolves as if the sign-up was received and sends nothing anywhere.
 * Replace the body of submitPartner() only; the form depends on nothing else.
 */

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
  /** When the sign-up was made (ISO 8601). */
  sentAt: string;
}

export type PartnerResult = { ok: true } | { ok: false; message: string };

export async function submitPartner(signup: PartnerSignup): Promise<PartnerResult> {
  void signup;
  // PLACEHOLDER: no delivery yet. The pause matches the reference mockup's sending state (700 ms).
  await new Promise((resolve) => setTimeout(resolve, 700));
  return { ok: true };
}
