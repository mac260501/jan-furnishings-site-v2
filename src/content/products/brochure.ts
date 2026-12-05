/**
 * The brochure flip book, the same on all three product pages. Copy is word for word from the flip book in
 * reference/product-pages/*.html (all six pages carry the same 12 pages).
 *
 * PLACEHOLDER (Jan to supply): the 12 pages are stand-ins marked "Sample page". To use the real brochure,
 * give a page an `image` (a file in /brochure) and the drawn content is replaced by that image.
 */

export interface BrochurePage {
  /** Dark cover style (first and last page). */
  dark: boolean;
  label: string;
  heading: string;
  list?: { name: string; value?: string }[];
  /** The three products, each with a colour chip. */
  types?: { name: string; sub: string; colour: string }[];
  swatches?: { code: string; colour: string }[];
  /** A line under the list. */
  note?: string;
  /** The line under the rule on a cover. */
  footnote?: string;
  /** Page number and footer text. Covers have none. */
  number?: number;
  foot?: string;
  /** A real page image that replaces the drawn content. */
  image?: string;
  placeholder?: true;
}

export const brochure = {
  label: 'Brochure',
  heading: 'Every fabric and style, in one book.',
  headingWidth: '11ch',
  lead: 'Turn the pages here, or keep a copy to read later.',
  // PLACEHOLDER (Jan to supply): the brochure PDF. The reference links to "#".
  download: { label: 'Download the brochure (PDF)', href: '#brochure-pdf', placeholder: true },
  hint: {
    spread: 'Click a page, drag it across, or use the arrow keys.',
    single: 'Tap a page or swipe it across.',
  },
  size: {
    spread: { w: 340, h: 378 },
    single: { w: 290, h: 322 },
  },
  bookLabel: 'Brochure. Use the arrow keys to turn the pages',
  prev: 'Previous page',
  next: 'Next page',
} as const;

export const brochurePages: BrochurePage[] = [
  {
    dark: true,
    label: 'Jan Furnishings brochure',
    heading: 'Fabrics, styles and accessories',
    footnote: 'janfurnishings.com',
    placeholder: true,
  },
  {
    dark: false,
    label: 'Made simple',
    heading: 'Curtains and blinds, made simple.',
    list: [
      { name: 'A short menu', value: '3 choices' },
      { name: 'An honest price range', value: 'Up front' },
      { name: 'One point of contact', value: 'Start to finish' },
      { name: 'Fitted within the week', value: 'In one day' },
    ],
    number: 2,
    foot: 'Sample page',
    placeholder: true,
  },
  {
    dark: false,
    label: 'Contents',
    heading: 'What is inside',
    list: [
      { name: 'Types and headings', value: '4' },
      { name: 'Fabrics: neutral', value: '6' },
      { name: 'Fabrics: grey', value: '7' },
      { name: 'Fabrics: brown', value: '8' },
      { name: 'Fabrics: colour', value: '9' },
      { name: 'Accessories', value: '10' },
      { name: 'Prices', value: '11' },
    ],
    number: 3,
    foot: 'Sample page',
    placeholder: true,
  },
  {
    dark: false,
    label: 'Types',
    heading: 'Three choices',
    types: [
      { name: 'Sheers', sub: 'Soft daylight and privacy', colour: '#EFE6D6' },
      { name: 'Blackout curtains', sub: 'A dark room at any hour', colour: '#57514A' },
      { name: 'Blackout blinds', sub: 'Blackout that rolls away', colour: '#7A736A' },
    ],
    number: 4,
    foot: 'Sample page',
    placeholder: true,
  },
  {
    dark: false,
    label: 'Headings',
    heading: 'Three ways to hang them',
    list: [
      { name: 'American pleat', value: 'Tailored' },
      { name: 'Wave', value: 'Even ripple' },
      { name: 'Eyelet', value: 'On a pole' },
    ],
    note: 'We bring a sample of each to your visit.',
    number: 5,
    foot: 'Sample page',
    placeholder: true,
  },
  {
    dark: false,
    label: 'Fabrics',
    heading: 'Neutral',
    swatches: [
      { code: 'N 01', colour: '#EFE6D6' },
      { code: 'N 02', colour: '#E8DCC6' },
      { code: 'N 03', colour: '#E2D3BA' },
      { code: 'N 04', colour: '#DCCBB0' },
      { code: 'N 05', colour: '#D6C6AC' },
      { code: 'N 06', colour: '#CDBB9E' },
      { code: 'N 07', colour: '#E9E0D2' },
      { code: 'N 08', colour: '#DFD3C0' },
      { code: 'N 09', colour: '#D4C5AE' },
      { code: 'N 10', colour: '#CBBBA2' },
      { code: 'N 11', colour: '#C2B095' },
      { code: 'N 12', colour: '#B9A688' },
      { code: 'N 13', colour: '#F1EADF' },
      { code: 'N 14', colour: '#E6DCCB' },
      { code: 'N 15', colour: '#DACDB8' },
      { code: 'N 16', colour: '#CFC0A8' },
    ],
    number: 6,
    foot: 'Sample page',
    placeholder: true,
  },
  {
    dark: false,
    label: 'Fabrics',
    heading: 'Grey',
    swatches: [
      { code: 'G 01', colour: '#E4E3E0' },
      { code: 'G 02', colour: '#D6D5D1' },
      { code: 'G 03', colour: '#C8C7C2' },
      { code: 'G 04', colour: '#BAB8B3' },
      { code: 'G 05', colour: '#ABA9A3' },
      { code: 'G 06', colour: '#9C9A94' },
      { code: 'G 07', colour: '#8D8B85' },
      { code: 'G 08', colour: '#7E7C76' },
      { code: 'G 09', colour: '#6F6D68' },
      { code: 'G 10', colour: '#605E5A' },
      { code: 'G 11', colour: '#52504C' },
      { code: 'G 12', colour: '#44423F' },
      { code: 'G 13', colour: '#D9D7D2' },
      { code: 'G 14', colour: '#B3B0AA' },
      { code: 'G 15', colour: '#8A8782' },
      { code: 'G 16', colour: '#5E5C58' },
    ],
    number: 7,
    foot: 'Sample page',
    placeholder: true,
  },
  {
    dark: false,
    label: 'Fabrics',
    heading: 'Brown',
    swatches: [
      { code: 'B 01', colour: '#D9C3A5' },
      { code: 'B 02', colour: '#CDB391' },
      { code: 'B 03', colour: '#C1A47E' },
      { code: 'B 04', colour: '#B5956C' },
      { code: 'B 05', colour: '#A8865B' },
      { code: 'B 06', colour: '#9A774C' },
      { code: 'B 07', colour: '#8C683F' },
      { code: 'B 08', colour: '#7E5A34' },
      { code: 'B 09', colour: '#704D2B' },
      { code: 'B 10', colour: '#624223' },
      { code: 'B 11', colour: '#55381D' },
      { code: 'B 12', colour: '#482F18' },
      { code: 'B 13', colour: '#C9AE8C' },
      { code: 'B 14', colour: '#A98B66' },
      { code: 'B 15', colour: '#8A6C48' },
      { code: 'B 16', colour: '#6B4F31' },
    ],
    number: 8,
    foot: 'Sample page',
    placeholder: true,
  },
  {
    dark: false,
    label: 'Fabrics',
    heading: 'Colour',
    swatches: [
      { code: 'C 01', colour: '#C9D3C5' },
      { code: 'C 02', colour: '#AEBFAC' },
      { code: 'C 03', colour: '#8FA690' },
      { code: 'C 04', colour: '#6F8B73' },
      { code: 'C 05', colour: '#C7D3DC' },
      { code: 'C 06', colour: '#A9BCCB' },
      { code: 'C 07', colour: '#8AA3B7' },
      { code: 'C 08', colour: '#6A879F' },
      { code: 'C 09', colour: '#E3CFC6' },
      { code: 'C 10', colour: '#D4B3A6' },
      { code: 'C 11', colour: '#C29786' },
      { code: 'C 12', colour: '#AD7B68' },
      { code: 'C 13', colour: '#E5DDBE' },
      { code: 'C 14', colour: '#D6CB9E' },
      { code: 'C 15', colour: '#C4B77E' },
      { code: 'C 16', colour: '#AFA062' },
    ],
    number: 9,
    foot: 'Sample page',
    placeholder: true,
  },
  {
    dark: false,
    label: 'Accessories',
    heading: 'The finishing parts',
    list: [
      { name: 'Tie-backs' },
      { name: 'Draw rods' },
      { name: 'Velcro fixing' },
      { name: 'Pelmet box' },
      { name: 'Pull-cord tracks' },
      { name: 'Curved tracks' },
      { name: 'Eyelet poles and end caps' },
    ],
    number: 10,
    foot: 'Sample page',
    placeholder: true,
  },
  {
    dark: false,
    label: 'Prices',
    heading: 'Per square metre, in dirhams',
    list: [
      { name: 'Sheers', value: '50 to 60' },
      { name: 'Blackout curtains', value: '70 to 80' },
      { name: 'Blackout blinds', value: '120 to 130' },
      { name: 'Sheers and blackout', value: '110 to 130' },
    ],
    note: 'Exact quote after we measure.',
    number: 11,
    foot: 'Sample page',
    placeholder: true,
  },
  {
    dark: true,
    label: 'Book a visit',
    heading: 'Pick a day. We come to you.',
    footnote: 'janfurnishings.com',
    placeholder: true,
  },
];
