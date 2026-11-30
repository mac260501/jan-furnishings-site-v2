/**
 * The one place a booking request leaves the page.
 *
 * NOT WIRED YET. Where requests are delivered (email, WhatsApp, a sheet, a CRM, a Netlify function) and
 * whether live availability is connected is Mohammad's decision. Until then this resolves as if the
 * request was received and sends nothing anywhere. Replace the body of submitBooking() only; the form
 * depends on nothing else.
 *
 * A picked day is a request, confirmed on WhatsApp. Never treat it as a booking.
 */

export type TimeOfDay = 'Morning' | 'Afternoon' | 'Evening';

export interface BookingRequest {
  /** Requested day as YYYY-MM-DD in the visitor's local calendar, or null for "suggest a day". */
  day: string | null;
  /** The same day as shown to the visitor, for example "Tue 1 Dec", or null. */
  dayLabel: string | null;
  /** Requested time of day, or null for any time. */
  time: TimeOfDay | null;
  /** Required: at least 2 characters. */
  name: string;
  /** Required: the WhatsApp number as typed, at least 7 digits. */
  whatsapp: string;
  /** Optional: products chosen, in the site's order; "Other" is replaced by the visitor's own words. */
  interests: string[];
  /** Optional: area in Dubai. */
  area: string;
  /** Optional: free notes. */
  notes: string;
  /** When the request was made (ISO 8601). */
  sentAt: string;
}

export type BookingResult = { ok: true } | { ok: false; message: string };

export async function submitBooking(request: BookingRequest): Promise<BookingResult> {
  void request;
  // PLACEHOLDER: no delivery yet. The pause matches the reference mockup's sending state.
  await new Promise((resolve) => setTimeout(resolve, 900));
  return { ok: true };
}
