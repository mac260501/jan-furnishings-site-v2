/**
 * The one place a booking request leaves the page: it opens WhatsApp to us with the request written out
 * (src/lib/whatsapp.ts). Nothing is stored or sent anywhere else. A picked day is a request, confirmed on
 * WhatsApp. Never treat it as a booking.
 */
import { openWhatsapp, whatsappMessage, whatsappUrl } from './whatsapp';

export type TimeOfDay = 'Morning' | 'Afternoon' | 'Evening';

export interface BookingRequest {
  /** Requested day as YYYY-MM-DD in the visitor's local calendar, or null for "suggest a day". */
  day: string | null;
  /** The same day as shown to the visitor, for example "Tue 1 Dec", or null. */
  dayLabel: string | null;
  /** Requested time of day, or null for any time. */
  time: TimeOfDay | null;
  /** The hours of that time of day as shown, for example "9 to 12", or null. */
  timeHours: string | null;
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
}

/** The words of the message (booking.whatsapp in src/content/site.ts). */
export interface BookingWords {
  to: string; intro: string; day: string; anyDay: string; noDay: string;
  name: string; tel: string; interest: string; area: string; notes: string;
}

/** Whether WhatsApp opened (false when the browser blocked the new tab), and the link to open it by hand. */
export interface BookingResult { opened: boolean; url: string }

export function bookingMessage(r: BookingRequest, w: BookingWords): string {
  const time = r.time ? `${r.time.toLowerCase()}${r.timeHours ? ` (${r.timeHours})` : ''}` : '';
  const day = r.dayLabel ? (time ? `${r.dayLabel}, ${time}` : r.dayLabel) : time ? `${w.anyDay}, ${time}` : w.noDay;
  return whatsappMessage(w.intro, [
    [w.day, day], [w.name, r.name], [w.tel, r.whatsapp], [w.interest, r.interests.join(', ')], [w.area, r.area], [w.notes, r.notes],
  ]);
}

/** Call straight from the submit, with nothing awaited before it (see openWhatsapp). */
export function submitBooking(request: BookingRequest, words: BookingWords): BookingResult {
  const url = whatsappUrl(words.to, bookingMessage(request, words));
  return { opened: openWhatsapp(url), url };
}
