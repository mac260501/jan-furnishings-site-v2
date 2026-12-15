/**
 * Every piece of copy and every placeholder on the home page lives here, so it can be replaced without
 * touching components. Copy is taken word for word from reference/home-desktop.html.
 *
 * Search for "PLACEHOLDER" to find each value that still needs a real answer, and who supplies it.
 * Rules (docs/PRODUCT.md): sentence case, no contractions, no exclamation marks, Dubai only,
 * never a fixed price before measuring, never a guaranteed date.
 */

import { money } from '../lib/partner-calc';

// ---------------------------------------------------------------------------------------------
// Site and links
// ---------------------------------------------------------------------------------------------

export const site = {
  name: 'Jan Furnishings',
  domain: 'janfurnishings.com',
  promise: 'Curtains and blinds, made simple.',
  /** Keyboard skip link, visible only when focused. */
  skip: 'Skip to content',
  // PLACEHOLDER (Jan to sign off): the reference has no page title or description.
  title: 'Jan Furnishings | Curtains and blinds in Dubai, made simple',
  description:
    'Custom sheers, blackout curtains and blackout blinds for homes in Dubai. Measured, made and fitted, with an honest price range before anyone visits.',
} as const;

/** Section anchors on the home page. */
export const anchors = {
  how: '#how-it-works',
  pricing: '#pricing',
  installs: '#recent-installs',
  questions: '#questions',
  book: '#book',
  top: '#top',
} as const;

// Confirmed by Mohammad (14 December 2026). Every WhatsApp link, the Call rows and the forms' WhatsApp messages
// are built from it.
export const phone = {
  /** As written on the page */
  shown: '+971 50 880 6292',
  /** Digits only, country code first, for wa.me and tel: */
  digits: '971508806292',
} as const;

// PLACEHOLDER (the address on the new domain): the email in the transitions brief's reference.
export const email = 'info@thejanfurniture.com';

export const links = {
  home: '/',
  // PLACEHOLDER (not built yet): the partner page and Arabic get their own handoff.
  sheers: '/sheers',
  blackoutCurtains: '/blackout-curtains',
  blackoutBlinds: '/blackout-blinds',
  contact: '/contact',
  partners: '/partners',
  arabic: '/ar',
  whatsapp: `https://wa.me/${phone.digits}`,
  call: `tel:+${phone.digits}`,
  email: `mailto:${email}`,
} as const;

/** Sections that only the home page has. On any other page, links to them go to the home page. */
const homeOnly: readonly string[] = [anchors.how, anchors.pricing, anchors.installs];
/** Pages with no questions of their own: their Questions links go to the home page's. */
const noQuestions: readonly string[] = [links.contact];
/** Pages with no booking form: their "Book a visit" links go to the contact page, which opens on the form. */
const noBooking: readonly string[] = [links.partners];

/** A page's path as it is served: no extension, no trailing slash, the home page as "/". */
export function servedPath(pathname: string): string {
  const p = pathname.replace(/\.html$/, '').replace(/(^|\/)index$/, '/').replace(/(.)\/$/, '$1');
  return p || '/';
}

/** A link as it should be written on the page at `pathname` (Astro.url.pathname). */
export function pageHref(href: string, pathname: string): string {
  const page = servedPath(pathname);
  if (page === '/') return href;
  if (href === anchors.book && noBooking.includes(page)) return links.contact;
  return homeOnly.includes(href) || (href === anchors.questions && noQuestions.includes(page)) ? links.home + href : href;
}

// ---------------------------------------------------------------------------------------------
// Products: always in this order
// ---------------------------------------------------------------------------------------------

export const products = [
  { key: 'sheers', name: 'Sheers', href: links.sheers },
  { key: 'blackoutCurtains', name: 'Blackout curtains', href: links.blackoutCurtains },
  { key: 'blackoutBlinds', name: 'Blackout blinds', href: links.blackoutBlinds },
] as const;

// ---------------------------------------------------------------------------------------------
// 1. Header
// ---------------------------------------------------------------------------------------------

export const header = {
  nav: [
    { label: 'Sheers', href: links.sheers },
    { label: 'Blackout curtains', href: links.blackoutCurtains },
    { label: 'Blackout blinds', href: links.blackoutBlinds },
    { label: 'How it works', href: anchors.how, extra: true },
  ],
  cta: { label: 'Book a visit', href: anchors.book },
  /** Beside "Book a visit" from 768px up (Mohammad's addition; phones have it in the menu) */
  contact: { label: 'Contact', href: links.contact },
  menuLabel: 'Menu',
  closeMenuLabel: 'Close menu',
  /** The phone menu (docs/MENU-BRIEF.md): the three products, the page sections, then WhatsApp and language. */
  menu: {
    big: [
      { label: 'Sheers', href: links.sheers },
      { label: 'Blackout curtains', href: links.blackoutCurtains },
      { label: 'Blackout blinds', href: links.blackoutBlinds },
    ],
    small: [
      { label: 'How it works', href: anchors.how },
      { label: 'Pricing', href: anchors.pricing },
      { label: 'Recent installs', href: anchors.installs },
      { label: 'Questions', href: anchors.questions },
      { label: 'Contact', href: links.contact },
    ],
    whatsapp: { label: 'Message us on WhatsApp', href: links.whatsapp },
    languages: [
      { label: 'English', href: links.home, current: true },
      { label: 'العربية', href: links.arabic, lang: 'ar' },
    ],
  },
} as const;

// ---------------------------------------------------------------------------------------------
// 2. Hero
// ---------------------------------------------------------------------------------------------

export const hero = {
  label: 'Custom curtains and blinds, Dubai',
  headline: 'Curtains and blinds, made simple.',
  primary: { label: 'Book a visit', href: anchors.book },
  secondary: { label: 'See the price range', href: anchors.pricing },
  // PLACEHOLDER (licence or replacement needed): hero photos are from photos/placeholder-stock/.
  panes: [
    {
      num: '01',
      name: 'Sheers',
      line: 'Soft daylight and privacy, all day.',
      go: 'View sheers',
      href: links.sheers,
      theme: 'paper',
      photo: 'sheers-balcony',
      alt: 'Sheer curtains drawn back from a balcony door at sunset',
    },
    {
      num: '02',
      name: 'Blackout curtains',
      line: 'Total darkness, whenever you want it.',
      go: 'View blackout curtains',
      href: links.blackoutCurtains,
      theme: 'charcoal',
      photo: 'blackout-bed',
      alt: 'A dim bedroom with blackout curtains drawn',
    },
    {
      num: '03',
      name: 'Blackout blinds',
      line: 'A clean, fitted look for any window.',
      go: 'View blackout blinds',
      href: links.blackoutBlinds,
      theme: 'charcoal',
      photo: 'roller-bedroom',
      alt: 'A blackout roller blind lowered in a dark bedroom',
    },
  ],
  /** Seconds between pane changes. */
  cycle: 2.5,
} as const;

// ---------------------------------------------------------------------------------------------
// 3. Neighbourhood strip
// ---------------------------------------------------------------------------------------------

export const areas = {
  label: 'Homes fitted in',
  listLabel: 'Areas of Dubai we have fitted homes in',
  /** Seconds for one full loop of the marquee. */
  loop: 84,
  // Logos supplied by Mohammad (src/assets/areas). PLACEHOLDER (permission): SOURCES.txt notes that
  // commercial-use permission from the developers has not been verified. If it is refused, switch to
  // the names-only strip in reference/alternatives/Areas.html.
  list: [
    { name: 'Emirates Hills', logo: 'emirates-hills' },
    { name: 'Arabian Ranches', logo: 'arabian-ranches' },
    { name: 'Palm Jumeirah', logo: 'palm-jumeirah' },
    { name: 'Dubai Hills Estate', logo: 'dubai-hills-estate' },
    { name: 'Downtown Dubai', logo: 'downtown-dubai' },
    { name: 'Dubai Marina', logo: 'dubai-marina' },
    { name: 'Dubai Creek Harbour', logo: 'dubai-creek-harbour' },
    { name: 'DAMAC Hills', logo: 'damac-hills' },
    { name: 'Jumeirah Lakes Towers', logo: 'jumeirah-lakes-towers' },
    { name: 'The Springs', logo: 'the-springs' },
  ],
} as const;

// ---------------------------------------------------------------------------------------------
// 4. How it works
// ---------------------------------------------------------------------------------------------

export const how = {
  label: 'How it works',
  heading: 'Four steps, normally done within the week.',
  lead: 'You deal with one person from the first message to the final fitting.',
  cta: { label: 'Book a visit', href: anchors.book },
  steps: [
    {
      num: '01',
      title: 'Book a visit',
      text: 'Message us on WhatsApp or use the form. We agree a time that suits you, and the visit is free.',
      chat: {
        out: 'Hi, I would like to book a home visit.',
        who: 'Jan Furnishings',
        reply: 'Of course. Which day suits you?',
      },
    },
    {
      num: '02',
      title: 'We measure',
      text: 'We measure every window and bring fabric samples, so you choose in your own light. You get your quote before we leave.',
      measure: { label: 'A window with its width and height being measured', width: '2.40 m', height: '2.70 m' },
    },
    {
      num: '03',
      title: 'We make',
      text: 'Your curtains or blinds are made to those measurements, in the fabric you chose.',
      // Close-ups of the real fabrics (photos/materials, cropped from the supplier shots in Assets/materials).
      swatches: [
        { name: 'Sheers', photo: 'material-sheers', alt: 'Close-up of the sheer fabric' },
        { name: 'Blackout curtains', photo: 'material-blackout-curtains', alt: 'Close-up of the blackout curtain fabric' },
        { name: 'Blackout blinds', photo: 'material-blackout-blinds', alt: 'Close-up of the blackout blind fabric' },
      ],
    },
    {
      num: '04',
      title: 'We fit',
      text: 'We install everything in a single day, normally the same week.',
      photo: {
        src: 'install-living',
        alt: 'Sheer and blackout curtains fitted in a living room',
        caption: 'Recent install, Dubai',
      },
    },
  ],
} as const;

// ---------------------------------------------------------------------------------------------
// 5. Pricing
// ---------------------------------------------------------------------------------------------

/** AED per square metre. docs/PRODUCT.md is the source; never show a fixed price. */
export const prices = {
  sheers: { from: 50, to: 60 },
  blackoutCurtains: { from: 70, to: 80 },
  blackoutBlinds: { from: 120, to: 130 },
  pair: { from: 110, to: 130 },
} as const;

export const pricing = {
  label: 'Pricing',
  heading: 'An honest range, before anyone visits.',
  lead: 'Every price is per square metre, in dirhams. The exact figure depends on the fabric you choose and the size of your windows.',
  currency: 'AED',
  unit: 'per square metre',
  // PLACEHOLDER (Jan to confirm how square metres are counted): examples assume a 2.4 by 2.7 m window.
  examplePrefix: 'A 2.4 by 2.7 m window: about',
  cards: [
    {
      key: 'sheers',
      kind: 0,
      dark: false,
      name: 'Sheers',
      feel: 'Soft daylight, and privacy from the street.',
      price: prices.sheers,
      example: 'AED 325 to 390',
      more: { label: 'See sheers', href: links.sheers },
      sceneLabel: 'A window with sheer curtains drawn across it, the room still bright',
    },
    {
      key: 'blackoutCurtains',
      kind: 1,
      dark: true,
      name: 'Blackout curtains',
      feel: 'A dark room at any hour of the day.',
      price: prices.blackoutCurtains,
      example: 'AED 455 to 520',
      more: { label: 'See blackout curtains', href: links.blackoutCurtains },
      sceneLabel: 'Blackout curtains closing over a window until the room is dark',
    },
    {
      key: 'blackoutBlinds',
      kind: 2,
      dark: true,
      name: 'Blackout blinds',
      feel: 'Blackout that rolls up out of the way.',
      price: prices.blackoutBlinds,
      example: 'AED 780 to 840',
      more: { label: 'See blackout blinds', href: links.blackoutBlinds },
      sceneLabel: 'A blackout blind lowering over a window until the room is dark',
    },
  ],
  pair: {
    kind: 3,
    name: 'Sheers and blackout curtains together',
    feel: 'Daylight through the day and a dark room at night, on the same window.',
    price: prices.pair,
    save: 'AED 10 less per square metre than buying the two separately.',
    sceneLabel: 'A window with sheers drawn and blackout curtains part closed',
  },
  tile: {
    title: 'Exact quote after we measure.',
    text: 'The visit is free, and we bring the fabric samples.',
    cta: { label: 'Book a visit', href: anchors.book },
  },
} as const;

// ---------------------------------------------------------------------------------------------
// 6. Recent installs
// ---------------------------------------------------------------------------------------------

export const installs = {
  label: 'Recent installs',
  heading: 'Our own work, in Dubai homes.',
  lead: 'Every photo here is a home we fitted. Drag to look around.',
  carouselLabel: 'Recent installs: 6 photos, described below',
  prevLabel: 'Previous install',
  nextLabel: 'Next install',
  // PLACEHOLDER (Jan to confirm): captions were guessed from the photos.
  // px and py are the focal point used to crop each photo into its card.
  photos: [
    { src: 'install-living', px: 0.36, py: 0.5, title: 'Living room', text: 'Sheers and blackout curtains' },
    { src: 'install-doors', px: 0.5, py: 0.5, title: 'Sliding doors', text: 'Sheers and blackout curtains' },
    { src: 'install-dining', px: 0.72, py: 0.5, title: 'Dining room', text: 'Sheers and blackout curtains' },
    { src: 'install-corner', px: 0.5, py: 0.5, title: 'Corner window', text: 'Sheers and blackout curtains' },
    { src: 'install-blackout-closed', px: 0.5, py: 0.5, title: 'Bedroom', text: 'Blackout curtains, closed' },
    { src: 'install-sheer', px: 0.5, py: 0.5, title: 'Full-height window', text: 'Sheers and blackout curtains' },
  ],
} as const;

// ---------------------------------------------------------------------------------------------
// 7. One point of contact
// ---------------------------------------------------------------------------------------------

export const contact = {
  label: 'One point of contact',
  heading: 'One number, from the first message to the final fitting.',
  lead: 'You are not passed from a salesperson to a fitter to a helpline. The contact who books your visit also answers every question after it.',
  link: { label: 'Message us on WhatsApp', href: links.whatsapp },
  asksLabel: 'Questions customers ask',
  asks: [
    { when: 'Before the visit', q: 'Can you come on Saturday morning?' },
    { when: 'While it is being made', q: 'How are my curtains coming along?' },
    { when: 'After the fitting', q: 'Could you adjust the length a little?' },
  ],
  card: {
    who: 'Jan Furnishings',
    list: ['Booking your visit', 'Updates on your order', 'Anything after the fitting'],
    same: 'All answered from the same number.',
  },
} as const;

// ---------------------------------------------------------------------------------------------
// 8. Questions (also used for the FAQPage structured data)
// ---------------------------------------------------------------------------------------------

export const questions = {
  label: 'Questions',
  heading: 'Good to know before you book.',
  lead: 'Pull one down. If yours is not here, ask us directly.',
  link: { label: 'Message us on WhatsApp', href: links.whatsapp },
  // PLACEHOLDER (Jan to sign off): "on a double track" and the "No" to preparing are assumptions.
  items: [
    {
      q: 'How does the home visit work?',
      a: 'We come to you, measure every window and show you fabric samples in your own light. You get your quote at the end of the visit, and there is no charge for it.',
    },
    {
      q: 'What will it cost?',
      a: 'Sheers are AED 50 to 60 per square metre, blackout curtains AED 70 to 80 and blackout blinds AED 120 to 130. Sheers and blackout curtains together are AED 110 to 130. You get the exact figure once we have measured.',
    },
    {
      q: 'How long until everything is fitted?',
      a: 'Installation normally happens the same week as your order and takes a single day.',
    },
    {
      q: 'Which areas do you cover?',
      a: 'We fit homes across Dubai.',
    },
    {
      q: 'Can I have sheers and blackout in the same room?',
      a: 'Yes. Many homes have a sheer for the day and a blackout curtain behind it for the night, on a double track.',
    },
    {
      q: 'Do I need to prepare anything for the visit?',
      a: 'No. We bring the fabric samples and everything we need to measure. We only need to be able to reach the windows.',
    },
  ],
} as const;

// ---------------------------------------------------------------------------------------------
// 9. Booking
// ---------------------------------------------------------------------------------------------

export const booking = {
  label: 'Book a visit',
  heading: 'Pick a day. We come to you.',
  lead: 'Choose a time and leave your number. Everything else happens at your home.',
  sure: ['Free, with no obligation to order', 'Fabric samples, seen in your own light', 'Your quote before we leave'],
  formLabel: 'Book a home visit',
  step1: 'Pick a day and time',
  step1Tag: 'Anywhere in Dubai',
  dayGroupLabel: 'Day',
  timeGroupLabel: 'Time of day',
  later: 'Later',
  laterLabel: 'Pick a later date',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  weekdays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
  /** Days shown as buttons, starting tomorrow. */
  nearDays: 7,
  /** How many months ahead the calendar reaches. */
  monthsAhead: 3,
  // PLACEHOLDER (Jan's real hours and days off): the reference offers every day, in these slots.
  slots: [
    { value: 'Morning', hours: '9 to 12' },
    { value: 'Afternoon', hours: '12 to 4' },
    { value: 'Evening', hours: '4 to 8' },
  ],
  daysOff: [] as number[], // 0 Sunday to 6 Saturday
  pickNone: 'No day in mind? Leave it blank and we will suggest one.',
  pickSome: { before: 'Requested: ', after: '. We confirm it on WhatsApp.' },
  step2: 'Tell us who to expect',
  name: { label: 'Your name', placeholder: 'Sara Ahmed', error: 'Enter your name', min: 2 },
  tel: { label: 'WhatsApp number', placeholder: '050 123 4567', error: 'Enter your phone number', minDigits: 7 },
  more: {
    button: 'Add products, area or notes',
    optional: 'Optional',
    interest: 'Interested in',
    chips: ['Sheers', 'Blackout curtains', 'Blackout blinds', 'Other'],
    otherPlaceholder: 'Tell us what you have in mind',
    otherLabel: 'What else are you interested in?',
    area: { label: 'Area in Dubai', placeholder: 'Dubai Hills' },
    notes: { label: 'Notes', placeholder: 'Number of windows, a room you have in mind, anything else' },
  },
  send: 'Book a visit',
  fine: 'Free, with no obligation to order.',
  // PLACEHOLDER (Mohammad to sign off): sending opens WhatsApp to us with this message written out. Lines with
  // nothing in them are left out. "Day" reads like "Tue 15 Dec, morning (9 to 12)".
  whatsapp: {
    to: links.whatsapp,
    intro: 'Hi, I would like to book a home visit.',
    day: 'Day',
    anyDay: 'Any day',
    noDay: 'No day in mind, please suggest one.',
    name: 'Name',
    tel: 'WhatsApp',
    interest: 'Interested in',
    area: 'Area',
    notes: 'Notes',
  },
  done: {
    thanks: 'Thank you.',
    // PLACEHOLDER (Mohammad to sign off): nothing reaches us until they press send in WhatsApp.
    ready: 'Your message is ready in WhatsApp. Send it there and we will confirm your visit.',
    open: 'Open WhatsApp',
    again: 'Open WhatsApp again',
    back: 'Change something',
    rows: { when: 'Requested', interest: 'Interested in', area: 'Area', notes: 'Notes' },
  },
} as const;

// ---------------------------------------------------------------------------------------------
// 10. Footer
// ---------------------------------------------------------------------------------------------

export const footer = {
  say: 'Curtains and blinds, made simple.',
  sub: 'Measured, made and fitted in Dubai.',
  cta: { label: 'Book a visit', href: anchors.book },
  whatsapp: { label: 'Message us on WhatsApp', href: links.whatsapp },
  navLabel: 'Footer',
  columns: [
    {
      heading: 'Products',
      items: [
        { label: 'Sheers', href: links.sheers },
        { label: 'Blackout curtains', href: links.blackoutCurtains },
        { label: 'Blackout blinds', href: links.blackoutBlinds },
      ],
    },
    {
      heading: 'Company',
      items: [
        { label: 'How it works', href: anchors.how },
        { label: 'Pricing', href: anchors.pricing },
        { label: 'Recent installs', href: anchors.installs },
        { label: 'Questions', href: anchors.questions },
        { label: 'Become a partner', href: links.partners },
      ],
    },
    {
      heading: 'Contact',
      items: [
        { label: 'Contact us', href: links.contact },
        { label: 'Book a visit', href: anchors.book },
        { label: 'Message us on WhatsApp', href: links.whatsapp },
        { label: 'Dubai, United Arab Emirates' },
      ],
    },
  ],
  copyright: `© ${new Date().getFullYear()} Jan Furnishings`,
  languages: [
    { label: 'English', href: links.home, current: true },
    { label: 'العربية', href: links.arabic, lang: 'ar' },
  ],
  up: { label: 'Back to top', href: anchors.top },
} as const;

// ---------------------------------------------------------------------------------------------
// 11. Floating island
// ---------------------------------------------------------------------------------------------

export const island = {
  regionLabel: 'Book a visit',
  pill: 'Book a free visit',
  open: 'Or go straight to the form',
  question: 'Pick a day',
  questionNote: 'Free, no obligation',
  tomorrow: 'Tomorrow',
  laterSmall: 'Another',
  later: 'Later',
  goLabel: 'Go to the booking form',
  /** Shown for a moment while the page scrolls to the form; "for" is followed by the day, e.g. "Tue 1 Dec". */
  leaving: 'Opening the booking form',
  leavingFor: 'Opening the form for',
} as const;

// ---------------------------------------------------------------------------------------------
// Contact page (/contact). docs/TRANSITIONS-PAGES-BRIEF.md section 3, reference/pages/contact-*.html
// PLACEHOLDER (Mohammad to sign off): all copy on this page is a draft.
// ---------------------------------------------------------------------------------------------

export const contactPage = {
  // PLACEHOLDER (Jan to sign off): the reference has no page title or description.
  title: 'Contact | Jan Furnishings',
  description: 'Book a free home visit anywhere in Dubai, or message, call or email Jan Furnishings first.',
  label: 'Contact',
  heading: 'Book a visit, or just ask.',
  lead: 'Pick a day and we come to you. If you would rather talk first, message or call.',
  /** Phones only: above the form */
  quick: { label: 'Message us on WhatsApp', href: links.whatsapp },
  ways: [
    { key: 'WhatsApp', value: phone.shown, href: links.whatsapp, external: true },
    { key: 'Call', value: phone.shown, href: links.call },
    { key: 'Email', value: email, href: links.email },
  ],
  // PLACEHOLDER (Jan's real hours and days off): the reference answers every day, 9 am to 8 pm, Dubai time.
  hours: {
    /** 24-hour clock, Dubai time: answering from `open` until `shut` */
    open: 9,
    shut: 20,
    /** Shown without script, where the live clock cannot run */
    still: 'We answer from 9 am to 8 pm, Dubai time.',
    line: 'Every day, 9 am to 8 pm. Home visits anywhere in Dubai.',
  },
  /** The live clock line: "It is 2:10 pm in Dubai. We are answering now." Built in ContactTop's script. */
  clock: { before: 'It is ', after: ' in Dubai. ', now: 'We are answering now.', from: 'We answer from ', tomorrow: ' tomorrow' },
  steps: {
    heading: 'What happens after you send it.',
    items: [
      { title: 'We confirm on WhatsApp', text: 'You get a message to confirm the day and time you picked, or to agree one.' },
      { title: 'We come to you', text: 'We measure every window and bring fabric samples, so you see them in your own light.' },
      { title: 'You get your quote', text: 'Before we leave. Fitting normally follows the same week and takes one day.' },
    ],
  },
} as const;

// ---------------------------------------------------------------------------------------------
// Partner page (/partners). docs/TRANSITIONS-PAGES-BRIEF.md section 4, reference/pages/partners-*.html
// PLACEHOLDER (Mohammad to sign off): all copy on this page is a draft.
// ---------------------------------------------------------------------------------------------

// PLACEHOLDER (Mohammad: expected to become 10). The partner's share of each invoice, in percent. Every rate
// on /partners (heading, steps, questions, sign-up, calculator) is built from this one value.
export const partnerRate = 15;
const rate = `${partnerRate}%`;
// PLACEHOLDER (Jan, against real job sizes): calculator ranges, starting values and the three shortcuts.
const invoiceStart = 6000;

export const partnerPage = {
  // PLACEHOLDER (Jan to sign off): the reference has no page title or description.
  title: 'Partners | Jan Furnishings',
  description: `Introduce a client who is moving into a home in Dubai and earn ${rate} of what they spend on curtains and blinds.`,
  hero: {
    label: 'Partners',
    heading: `Introduce a client. Earn ${rate} of what they spend.`,
    lead: 'For relocation consultants, agents, designers and anyone whose clients are moving into a home in Dubai. We measure, make and fit their curtains and blinds. You are paid on every invoice.',
    join: { label: 'Become a partner', href: '#join' },
    how: { label: 'How it works', href: '#how' },
  },
  calc: {
    label: 'What you could earn',
    perLabel: 'Count clients by the week or the month',
    perOptions: [
      { value: 'week', label: 'A week' },
      { value: 'month', label: 'A month' },
    ],
    perStart: 'month',
    clients: { label: 'Clients you introduce', start: 4, max: { week: 10, month: 20 } },
    invoice: { label: 'Average invoice', min: 2000, max: 30000, step: 500, start: invoiceStart },
    setsLabel: 'Typical invoices',
    sets: [
      { label: 'Apartment', value: 4000 },
      { label: 'Villa', value: 9000 },
      { label: 'Whole villa', value: 20000 },
    ],
    earn: 'You earn',
    yearLabel: 'a year at this pace',
    eachLabel: 'from each client',
    words: {
      currency: 'AED',
      one: 'client a',
      many: 'clients a',
      every: 'every',
      units: { week: 'week', month: 'month' },
      invoiceSay: ' with an average invoice of ',
      brings: ' brings you ',
    },
  },
  steps: {
    heading: 'An introduction is all we need.',
    items: [
      // PLACEHOLDER (Jan): how a referral is tracked.
      { title: 'Introduce your client', text: 'Send us their name and number on WhatsApp, or have them mention you when they book.' },
      { title: 'We look after them', text: 'We visit, measure, quote and fit, normally within the same week. One person deals with them throughout.' },
      // PLACEHOLDER (Jan): when a partner is paid.
      { title: `You are paid ${rate}`, text: 'Of the invoice, once your client has paid. We send you the figure for every job.' },
    ],
  },
  why: {
    heading: 'Your name is on the introduction. We treat it that way.',
    lead: "A referral puts your reputation in someone else's hands. This is what your client gets.",
    points: [
      { title: 'One point of contact', text: 'Your client deals with the same person from the first visit to the final fitting.' },
      { title: 'A price range up front', text: 'Published per square metre, with the exact quote after we measure. Nothing for you to explain later.' },
      { title: 'Fitted within the week', text: 'Installation normally happens the same week as the order and takes a single day.' },
      // PLACEHOLDER (Jan): "Your client pays the same price as anyone else" is assumed.
      { title: 'The same price as anyone else', text: 'Your commission comes from our side. Your client pays what every customer pays.' },
    ],
  },
  questions: {
    heading: 'What partners ask.',
    // PLACEHOLDER (Jan): payment timing, tracking, same price and "no limit" are assumed.
    items: [
      { q: 'How much do I earn?', a: `${rate} of the invoice for every client you introduce who orders. On a typical AED ${money(invoiceStart)} job that is AED ${money((invoiceStart * partnerRate) / 100)}.` },
      { q: 'When am I paid?', a: 'Once your client has paid their invoice. We send you the figure for each job.' },
      { q: 'How do you know a client came from me?', a: 'Send us their name and number before we visit, or have them mention you when they book. We record it against your name.' },
      { q: 'Does my client pay more?', a: 'No. Your client pays the same price as anyone else.' },
      { q: 'Is there a limit to how many clients I can send?', a: 'No. Every client you introduce who orders counts.' },
      { q: 'Do I need to sell anything?', a: 'No. An introduction is all we need. We do the visit, the quote and the fitting.' },
    ],
  },
  join: {
    id: 'join',
    label: 'Become a partner',
    heading: 'Tell us who you are. We set you up on WhatsApp.',
    lead: 'Two details are enough to start. Everything else is optional.',
    // PLACEHOLDER (Jan): "Free to join" and "No targets and no limit" are assumed.
    sure: ['Free to join', 'No targets and no limit', `${rate} of every invoice`],
    formLabel: 'Become a partner',
    optional: 'optional',
    name: { label: 'Your name', placeholder: 'Sara Ahmed', error: 'Enter your name', min: 2 },
    tel: { label: 'WhatsApp number', placeholder: '050 123 4567', error: 'Enter your phone number', minDigits: 7 },
    company: { label: 'Company', placeholder: 'Where you work' },
    email: { label: 'Email', placeholder: 'you@company.com' },
    role: { legend: 'What you do', options: ['Relocation', 'Real estate', 'Interior design', 'Fit-out', 'Property management', 'Holiday homes', 'Other'] },
    notes: { label: 'Anything we should know', placeholder: 'How many clients you see a month, the areas you cover, anything else' },
    send: 'Become a partner',
    fine: 'We reply on WhatsApp to set you up.',
    // PLACEHOLDER (Mohammad to sign off): sending opens WhatsApp to us with this message written out; empty lines
    // are left out.
    whatsapp: {
      to: links.whatsapp,
      intro: 'Hi, I would like to become a Jan Furnishings partner.',
      name: 'Name',
      tel: 'WhatsApp',
      company: 'Company',
      email: 'Email',
      role: 'What I do',
      notes: 'Notes',
    },
    done: {
      before: 'Thank you, ',
      after: '.',
      // PLACEHOLDER (Mohammad to sign off): nothing reaches us until they press send in WhatsApp.
      text: 'Your message is ready in WhatsApp. Send it there and we will set you up.',
      open: 'Open WhatsApp',
      again: 'Open WhatsApp again',
      back: 'Change something',
    },
  },
} as const;
