/**
 * Blackout blinds page. Copy is word for word from reference/product-pages/blackout-blinds-desktop.html.
 * Search for "placeholder: true" or "PLACEHOLDER" to find what still needs a real answer.
 */
import type { ProductContent } from './types';

export const blackoutBlinds: ProductContent = {
  key: 'blackoutBlinds',
  slug: 'blackout-blinds',
  name: 'Blackout blinds',
  theme: 'charcoal',
  headerTheme: 'charcoal',
  // PLACEHOLDER (Jan to sign off): the reference has no page title. The description is the hero lead.
  meta: {
    title: 'Jan Furnishings | Blackout blinds in Dubai',
    description: 'Blinds that sit inside the window frame, come down to shut out the day, and wind into a slim roll when you want the view back.',
    ogImage: 'hero-blackout-blinds-desktop.jpg',
    placeholder: true,
  },
  hero: {
    islandDark: true,
    kind: 'blinds',
    light: false,
    shader: 'blind',
    uniforms: { uCloth: '#BDB7AD', uWall: '#EFEAE0', uFloor: '#B79B78', uDay: '#F4F4F0', uGlass: 0.42 },
    canvasLabel: 'A room with three tall windows on a clear morning. A blackout blind comes down over each window in turn until the room is dark and only a thin line of light is left down each side',
    posters: { desktop: 'hero-blackout-blinds-desktop.jpg', phone: 'hero-blackout-blinds-phone.jpg' },
    label: 'Blackout blinds',
    headline: 'Blackout that rolls up out of the way.',
    headlineWidth: '17ch',
    lead: 'Blinds that sit inside the window frame, come down to shut out the day, and wind into a slim roll when you want the view back.',
    leadWidth: '44ch',
    price: { amount: 'AED 120 to 130', rest: 'per square metre. Exact quote after we measure.' },
    book: 'Book a visit',
    seeStyles: 'See the styles',
    peek: { open: 'Raise the blinds', close: 'Lower the blinds' },
  },
  facts: {
    theme: 'paper',
    islandDark: false,
    sun: false,
    items: [
      { unit: 'AED', value: '120 to 130', text: 'per square metre. Exact quote after we measure.' },
      { value: '1 visit', text: 'to measure, choose your fabric and get your quote.' },
      { value: '1 day', text: 'to fit, normally in the same week.' },
    ],
  },
  // PLACEHOLDER (licence or replacement needed): the photo is from photos/placeholder-stock/.
  feel: {
    label: 'What it is like',
    heading: 'Down for the dark. Up, and they are gone.',
    headingWidth: '15ch',
    points: [
      {
        title: 'Nothing on the wall',
        text: 'A blind lives inside the window frame, so it takes no wall or floor space and clears desks, sofas and radiators.',
      },
      {
        title: 'Dark when you need it',
        text: 'Blackout fabric stops daylight at the glass. Lower it for sleep, for a film, or for a screen in the afternoon sun.',
      },
      {
        title: 'Mind the edges',
        text: 'An open roller leaves a thin line of light down each side. If you want the room fully dark, we fit side channels to close it.',
      },
    ],
    photo: 'roller-bedroom',
    alt: 'A dark bedroom with roller blinds lowered almost to the sill and a strip of daylight beneath them',
    ratio: '4 / 5',
    placeholder: true,
  },
  styles: {
    theme: 'charcoal',
    islandDark: true,
    label: 'Styles',
    heading: 'Three kinds of blind.',
    headingWidth: '14ch',
    lead: 'Each one covers the window in its own way, and each lifts clear of the glass when you want the view.',
    tablistLabel: 'Choose a blind',
    canvasLabel: 'A window with the chosen blind part-way down',
    shader: 'blindtypes',
    uniforms: { uWall: '#EFE9DD', uCurtain: '#B4AEA4', uMetal: '#96815A' },
    weights: ['uA', 'uB', 'uC'],
    items: [
      {
        name: 'Roller',
        text: 'One flat sheet that winds onto a tube at the top. The cleanest look and the darkest room, and the usual choice for a bedroom.',
        on: 'Rolls onto a tube',
        still: 'styles-blackout-blinds-roller.jpg',
      },
      {
        name: 'Roman',
        text: 'Fabric that gathers into soft, even folds as it rises. Warmer than a roller, with a blackout lining behind the cloth.',
        on: 'Folds up in pleats',
        still: 'styles-blackout-blinds-roman.jpg',
      },
      {
        name: 'Zebra',
        text: 'Two layers of sheer and solid bands. Line the bands up for daylight, offset them for privacy. It dims a room; it does not black it out.',
        on: 'Two layers, in stripes',
        still: 'styles-blackout-blinds-zebra.jpg',
      },
    ],
  },
  // PLACEHOLDER (real photos needed): accessory photos are another company's product photos.
  accessories: {
    theme: 'paper',
    islandDark: false,
    label: 'Accessories',
    heading: 'The parts that finish the job.',
    headingWidth: '14ch',
    lead: 'Small parts that decide how dark the room gets and how the blind is worked. None of them is required.',
    items: [
      {
        photo: 'accb-cassette',
        alt: 'Three blind cassettes in black and white, each with a bead chain',
        position: '50% 50%',
        fit: false,
        title: 'Cassette',
        text: 'A slim box over the roll. It hides the tube and tidies the top of the window.',
        placeholder: true,
      },
      {
        photo: 'accb-channels',
        alt: 'A black blind running in a channel at the side of a window, with a close view of the channel',
        position: '50% 50%',
        fit: false,
        title: 'Side channels',
        text: 'Aluminium channels down each side that close the gap where light gets in. The way to a fully dark room.',
        placeholder: true,
      },
      {
        photo: 'accb-bar',
        alt: 'The weighted bar along the bottom edge of a cream blind',
        position: '50% 60%',
        fit: false,
        title: 'Bottom bar',
        text: 'A weighted bar along the lower edge, so the blind hangs straight and sits flat on the sill.',
        placeholder: true,
      },
      {
        photo: 'accb-fit',
        alt: 'The end of a roller blind with its sprung fitting and bead chain',
        position: '50% 50%',
        fit: false,
        title: 'No-drill fitting',
        text: 'A sprung fitting that grips inside the window frame. No holes in the wall, which suits a rented home.',
        placeholder: true,
      },
    ],
    note: {
      title: 'See them at the visit',
      text: 'We bring every one of these with us. You only pay for the ones you choose.',
      link: 'Book a visit',
      strip: true,
    },
  },
  // PLACEHOLDER (own install photos needed): the three gallery photos are stock.
  gallery: {
    islandDark: true,
    label: 'Recent installs',
    heading: 'Blinds we have fitted.',
    headingWidth: '15ch',
    tiles: [
      {
        kind: 'photo',
        title: 'Corner room',
        sub: 'Roller blinds, half lowered',
        size: 'big',
        photo: 'roller-corner',
        position: '50% 40%',
        placeholder: true,
        tagged: true,
      },
      {
        kind: 'photo',
        title: 'Bedroom',
        sub: 'Blackout roller blinds',
        size: 'tall',
        photo: 'roller-bedroom',
        position: '40% 50%',
        placeholder: true,
        tagged: true,
      },
      {
        kind: 'photo',
        title: 'Living room',
        sub: 'Zebra blind',
        size: 'tall',
        photo: 'blind-cat',
        position: '50% 35%',
        placeholder: true,
        tagged: true,
      },
    ],
  },
  pairing: {
    theme: 'paper',
    islandDark: false,
    sceneKind: 0,
    sceneLabel: 'A window with sheer curtains drawn across it, the room still bright',
    label: 'Goes well with',
    heading: 'Add sheers in front',
    line: 'A sheer curtain in front of the blind softens the window by day, and the blind behind it takes care of the night.',
    link: { label: 'See sheers', to: 'sheers' },
    price: { from: 50, to: 60, unit: 'per square metre, for the sheers' },
  },
  questions: [
    {
      q: 'How dark does the room get?',
      a: 'The fabric lets no light through. An open roller leaves a thin line of light down each side, and side channels close that gap if you want the room fully dark.',
    },
    {
      q: 'Should I have curtains or blinds?',
      a: 'Blinds sit inside the window frame and take up no wall or floor space, which suits small rooms, kitchens and windows above furniture. Curtains cover more and soften a room. Many homes use both.',
    },
    {
      q: 'Which blind should I choose?',
      a: 'Roller is the simplest and the darkest. Roman has soft folds and suits a living room. Zebra lets you choose between daylight and privacy, but it dims a room rather than blacking it out.',
    },
    {
      q: 'Can they be motorised?',
      a: 'Yes. A motor fits inside the tube and runs from a remote or your phone. We price it into your quote if you want it.',
    },
    {
      q: 'What will it cost?',
      a: 'Blackout blinds are AED 120 to 130 per square metre. You get the exact figure once we have measured.',
    },
    {
      q: 'How long until they are fitted?',
      a: 'Installation normally happens the same week as your order and takes a single day.',
    },
  ],
};
