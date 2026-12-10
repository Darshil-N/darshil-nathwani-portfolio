/**
 * On Campus: the clubs and the events, for the club passes (src/components/Community.tsx).
 *
 * To add an event, add a block to EVENTS; to remove one, delete its block. Events are shown newest
 * first (by `date`), on the pass of the club named in `club`. A club with no events still shows.
 * To add a club, add it to CLUBS (its logo goes in public/Logos/).
 */

export type ClubId = 'numerano' | 'aws';

export interface Club {
  id: ClubId;
  /** shown big on the pass */
  name: string;
  /** printed along the lanyard strap */
  strap: string;
  /** the lanyard's ribbon colour */
  ribbon: string;
  /** under the name, e.g. the college */
  sub: string;
  /** path under public/, shown in the logo window; a monogram is used if it's missing */
  logo: string;
  /** the monogram fallback */
  mono: string;
  /** member number printed on the pass */
  no: string;
  /** where the pass's QR code leads */
  link: string;
  /** the QR code image (public/qr/), made from `link` */
  qr: string;
  /** roles, newest first */
  roles: { role: string; when: string }[];
  /** lanyard length in px: different lengths make the passes hang at different heights */
  strapLen: number;
}

export interface ClubEvent {
  club: ClubId;
  /** the event's name */
  event: string;
  /** a short label for the kind of event, e.g. 'CP', 'CTF', 'TALK' */
  kind: string;
  /** optional: the bigger event it was part of, e.g. 'MATRIX 2026' */
  tag?: string;
  /** YYYY-MM-DD */
  date: string;
  /** your role in it */
  role: string;
  /** optional: platform or venue, e.g. 'HackerRank' */
  on?: string;
  /** one or two sentences: what you did */
  what: string;
}

export const CLUBS: Club[] = [
  {
    id: 'numerano',
    name: 'Numerano',
    strap: 'NUMERANO',
    ribbon: '#2B2C8F',
    sub: 'DSCE',
    logo: '/Logos/numerano.png',
    mono: 'N',
    no: '0742',
    link: 'https://www.linkedin.com/company/numerano/',
    qr: '/qr/numerano.svg',
    roles: [
      { role: 'Tech Team Lead', when: 'Dec 2026 – Present' },
      { role: 'Tech Team Member', when: 'Jan 2026 – Dec 2026' },
    ],
    strapLen: 250,
  },
  {
    id: 'aws',
    name: 'AWS Student Builder Group',
    strap: 'AWS SBG · DSCE',
    ribbon: '#58288C',
    sub: 'DSCE',
    logo: '/Logos/aws-sbg.png',
    mono: 'AWS',
    no: '1186',
    link: 'https://www.linkedin.com/company/aws-cloud-club-dsce',
    qr: '/qr/aws-sbg.svg',
    roles: [{ role: 'Tech Team Member', when: 'Apr 2026 – Present' }],
    strapLen: 320,
  },
];

export const EVENTS: ClubEvent[] = [
  {
    club: 'numerano',
    event: 'Infinite Loop',
    kind: 'CP',
    tag: 'MATRIX 2026',
    date: '2026-12-11',
    role: 'In charge',
    on: 'HackerRank',
    what: 'A competitive programming contest at Numerano’s Matrix. I designed the problems and ran the whole competition on HackerRank.',
  },
  {
    club: 'aws',
    event: 'Capture the Flag',
    kind: 'CTF',
    tag: 'AWS SBG',
    date: '2026-05-30',
    role: 'Challenge designer',
    what: 'Designed the CTF challenges the participants had to crack.',
  },
];

/** A club's events, newest first. */
export const eventsFor = (club: ClubId) => EVENTS.filter((e) => e.club === club).sort((a, b) => b.date.localeCompare(a.date));

/** "2026-12-11" → { day: '11', month: 'DEC', year: '2026' } */
export function splitDate(date: string) {
  const [y, m, d] = date.split('-');
  const month = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][Number(m) - 1] ?? '';
  return { day: String(Number(d)), month, year: y };
}
