/**
 * ON CAMPUS — club passes on lanyards.
 *
 * Each pass hangs from a V of woven lanyard strap (printed with the club's name, as real ones are),
 * meeting at a metal swivel clip that holds the card by its slot. The physics is a real two-part
 * pendulum: the strap swings from above, and the card swings on its own pivot at the clip, so it lags
 * and overshoots the strap; it twists a little in 3D as it moves and casts a soft shadow on the wall.
 * Drag a pass and it swings; hover tilts it under a moving laminate gloss; click turns it over to show
 * what I did there. On phones a tap brings it to the centre, in focus, and turns it over.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { CLUBS, eventsFor, splitDate, type Club } from '../data/community';

const BG = '#0C0C0E';
const TXT = '#F8FAFC';
const LIME = '#A3E635';
const MONO = "'JetBrains Mono', monospace";
const SERIF = "'DM Serif Display', serif";
const SANS = "'Inter Tight', sans-serif";
const E = [0.22, 1, 0.36, 1] as const;

const CW = 300, CH = 490; // card, px
const CLIP_H = 78; // the crimp and the clasp, from the V to the card's slot
const RIB = 34; // the ribbon's width
const SPREAD = 74; // half the distance between the two strap ends at the top

/* ───────── the card's faces ───────── */
/* ───────── the role: set huge up the card's right edge, bleeding off it ───────── */
const level = (r: string) => r.split(' ').pop()!.toUpperCase(); // "Tech Team Lead" → "LEAD"
const since = (w: string) => w.toUpperCase().replace(' – PRESENT', ' → NOW');

/** Earlier roles, as a quiet footnote. */
function Earlier({ c }: { c: Club }) {
  if (c.roles.length < 2) return null;
  return (
    <div style={{ marginTop: 14, fontFamily: MONO, fontSize: 8.5, lineHeight: 1.6, letterSpacing: '0.14em', color: 'rgba(248,250,252,0.42)' }}>
      {c.roles.slice(1).map((r) => <div key={r.role} style={{ fontFamily: MONO }}>PREVIOUSLY · {r.role.toUpperCase()} · {r.when.toUpperCase()}</div>)}
    </div>
  );
}

function Role({ c }: { c: Club }) {
  const now = c.roles[0];
  const word = level(now.role);
  const lead = word === 'LEAD';
  return (
    <>
      <div aria-hidden style={{ position: 'absolute', right: lead ? -12 : -6, bottom: 52, transformOrigin: 'right bottom', transform: 'rotate(-90deg) translateX(100%)', whiteSpace: 'nowrap', fontFamily: SANS, fontWeight: lead ? 900 : 800, fontSize: word.length > 4 ? 60 : 92, lineHeight: 0.78, letterSpacing: word.length > 4 ? '-0.03em' : '-0.05em', color: lead ? LIME : 'rgba(248,250,252,0.82)', pointerEvents: 'none' }}>
        {word}
      </div>
      <div style={{ position: 'absolute', left: 20, bottom: 58, fontFamily: MONO, fontSize: 9, fontWeight: 600, letterSpacing: '0.2em', lineHeight: 1.7, color: 'rgba(248,250,252,0.55)' }}>
        <div style={{ fontFamily: MONO, color: TXT }}>TECH TEAM</div>
        <div style={{ fontFamily: MONO }}>{since(now.when)}</div>
      </div>
    </>
  );
}

function Front({ c, gloss }: { c: Club; gloss: number }) {
  const [logoOk, setLogoOk] = useState(true);
  const [qrOk, setQrOk] = useState(true);
  return (
    <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', borderRadius: 16, overflow: 'hidden', background: 'linear-gradient(165deg, #1b1b1f 0%, #111114 55%, #16161a 100%)' }}>
      {/* the print: a fine dot screen, as printed plastic has */}
      <div aria-hidden style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.035) 0.8px, transparent 0.9px)', backgroundSize: '6px 6px' }} />
      {/* a lime band across the top, with the slot punched through it */}
      <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 64, background: `linear-gradient(180deg, ${LIME}, #93d42c)` }} />
      <div aria-hidden style={{ position: 'absolute', top: 16, left: '50%', width: 52, height: 11, marginLeft: -26, borderRadius: 11, background: BG, boxShadow: 'inset 0 2px 3px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.35)' }} />
      {/* the band is printed with the club's name, faintly, like the lanyard fabric */}
      <div aria-hidden style={{ position: 'absolute', left: -10, right: -10, top: 30, height: 30, overflow: 'hidden', whiteSpace: 'nowrap', fontFamily: SANS, fontWeight: 900, fontSize: 26, lineHeight: '30px', letterSpacing: '-0.02em', color: 'rgba(12,12,14,0.055)', fontStyle: 'italic' }}>
        {Array.from({ length: 6 }, () => c.strap).join('  ·  ')}
      </div>
      <div style={{ position: 'absolute', top: 34, left: 20, right: 20, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', color: BG }}>
        <span style={{ fontFamily: SANS, fontWeight: 900, fontStyle: 'italic', fontSize: 20, letterSpacing: '-0.01em', lineHeight: 1 }}>TECH CREW</span>
        <span style={{ fontFamily: MONO, fontSize: 10, fontWeight: 700, letterSpacing: '0.12em' }}>№ {c.no}</span>
      </div>

      {/* the logo */}
      <div style={{ position: 'absolute', top: 88, left: 20, width: 112, height: 112, borderRadius: 14, background: '#08080a', border: '1px solid rgba(255,255,255,0.08)', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
        {logoOk
          ? <img src={c.logo} alt="" onError={() => setLogoOk(false)} style={{ width: '82%', height: '82%', objectFit: 'contain' }} draggable={false} />
          : <span style={{ fontFamily: SERIF, fontSize: c.mono.length > 1 ? 32 : 58, color: LIME }}>{c.mono}</span>}
      </div>
      <div style={{ position: 'absolute', top: 96, left: 148, right: 14 }}>
        <div style={{ fontFamily: MONO, fontSize: 8.5, letterSpacing: '0.2em', color: 'rgba(248,250,252,0.42)', textAlign: 'center' }}>NAME</div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 18, lineHeight: 1.05, letterSpacing: '-0.01em', color: TXT, marginTop: 6, textAlign: 'center' }}>DARSHIL<br />NATHWANI</div>
        {/* a real, scannable QR code to the club's page */}
        {qrOk && (
          <a href={c.link} target="_blank" rel="noreferrer" data-sticker aria-label={`${c.name} on LinkedIn`} style={{ display: 'flex', justifyContent: 'center', marginTop: 12, minHeight: 0, textDecoration: 'none' }}>
            <img src={c.qr} alt="" onError={() => setQrOk(false)} draggable={false} style={{ width: 52, height: 52, display: 'block', background: LIME, borderRadius: 3, boxShadow: '0 0 14px -4px rgba(163,230,53,0.6)' }} />
          </a>
        )}
      </div>

      {/* the club, then its roles and when */}
      <div style={{ position: 'absolute', left: 20, right: 82, top: 240, bottom: 52, display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: c.name.length > 12 ? 30 : 40, lineHeight: 0.98, letterSpacing: '-0.04em', color: TXT }}>{c.name}</div>
        <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.22em', marginTop: 8, color: 'rgba(248,250,252,0.4)' }}>{c.sub} · STUDENT CHAPTER</div>
        <Earlier c={c} />
        <div style={{ flex: 1 }} />
      </div>

      <Role c={c} />

      {/* a holographic security strip, and the footer */}
      <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 40, borderTop: '1px solid rgba(255,255,255,0.07)', background: `linear-gradient(110deg, transparent ${gloss * 100 - 45}%, rgba(163,230,53,0.45) ${gloss * 100 - 12}%, rgba(120,220,255,0.4) ${gloss * 100}%, rgba(255,140,220,0.32) ${gloss * 100 + 12}%, transparent ${gloss * 100 + 45}%), repeating-linear-gradient(90deg, rgba(255,255,255,0.045) 0 2px, transparent 2px 5px)`, mixBlendMode: 'screen' }} />
      <div style={{ position: 'absolute', left: 20, right: 20, bottom: 14, display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 9, letterSpacing: '0.2em', color: 'rgba(248,250,252,0.62)' }}>
        <span style={{ fontFamily: MONO }}>EVENT LOG</span>
        <span style={{ fontFamily: MONO }}>TURN ↻</span>
      </div>

      {/* the laminate: a broad gloss that slides as the card turns, and a bright edge */}
      <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: `linear-gradient(${115 + gloss * 30}deg, transparent ${gloss * 70}%, rgba(255,255,255,0.11) ${gloss * 70 + 8}%, rgba(255,255,255,0.03) ${gloss * 70 + 20}%, transparent ${gloss * 70 + 34}%)` }} />
      <div aria-hidden style={{ position: 'absolute', inset: 0, borderRadius: 16, pointerEvents: 'none', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.09), inset 0 1px 0 rgba(255,255,255,0.18)' }} />
    </div>
  );
}

/* ───────── the back: one die-cut vinyl sticker per event ───────── */
type Ev = ReturnType<typeof eventsFor>[number];
const STICKER = 118;
// the vinyl colours, taken in turn
const VINYL = [
  { fill: LIME, ink: BG, accent: BG },
  { fill: '#151518', ink: LIME, accent: TXT },
  { fill: '#F2F1EC', ink: BG, accent: '#6b8f1f' },
];
// where stickers land, as fractions of the sticker area, with a tilt; the first few slots are the best spots
const SLOTS = [
  { x: 0.34, y: 0.3, r: -9 }, { x: 0.68, y: 0.56, r: 11 }, { x: 0.3, y: 0.76, r: 6 },
  { x: 0.72, y: 0.2, r: -14 }, { x: 0.52, y: 0.88, r: -4 }, { x: 0.78, y: 0.86, r: 15 },
];

/** The sticker's die-cut outline, by kind of event. */
function shapePath(kind: string, s: number) {
  const c = s / 2;
  if (kind === 'CP') return `M${c} 4 A${c - 4} ${c - 4} 0 1 1 ${c - 0.01} 4 Z`;
  if (kind === 'CTF') return `M${c} 6 L${s - 10} ${s * 0.22} L${s - 14} ${s * 0.62} Q${c} ${s - 4} ${c} ${s - 4} Q${c} ${s - 4} 14 ${s * 0.62} L10 ${s * 0.22} Z`;
  const pts = Array.from({ length: 6 }, (_, k) => {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
    return `${c + Math.cos(a) * (c - 5)} ${c + Math.sin(a) * (c - 5)}`;
  });
  return `M${pts.join(' L')} Z`;
}

/** One sticker: vinyl in a die-cut shape with a white cut edge and a gloss. */
function Sticker({ e, k, size = STICKER }: { e: Ev; k: number; size?: number }) {
  const v = VINYL[k % VINYL.length];
  const d = shapePath(e.kind, size);
  const id = `st-${useId().replace(/:/g, '')}`;
  const { day, month } = splitDate(e.date);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <clipPath id={id}><path d={d} /></clipPath>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.38" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.08" />
        </linearGradient>
      </defs>
      {/* its shadow on the card, then the white backing it was cut from */}
      <path d={d} fill="rgba(0,0,0,0.38)" stroke="rgba(0,0,0,0.38)" strokeWidth={9} strokeLinejoin="round" transform="translate(2 5)" />
      {/* the white backing the sticker was cut from, a little larger than the print */}
      <path d={d} fill="#fbfbf8" stroke="#fbfbf8" strokeWidth={9} strokeLinejoin="round" />
      <path d={d} fill={v.fill} />
      <g clipPath={`url(#${id})`}>
        {e.kind === 'CTF' && (
          <g transform={`translate(${size / 2 - 11} ${size * 0.2})`} fill="none" stroke={v.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 2 V30" />
            <path d="M3 3 H20 L16 9 L20 15 H3" fill={v.ink} />
          </g>
        )}
        <text x={size / 2} y={e.kind === 'CTF' ? size * 0.62 : size * 0.5} textAnchor="middle" dominantBaseline="middle" fill={v.ink} style={{ font: `900 ${e.kind === 'CP' ? size * 0.3 : e.kind.length > 3 ? size * 0.17 : size * 0.22}px 'Inter Tight', sans-serif`, letterSpacing: '-0.04em' }}>
          {e.kind === 'CP' ? '{ }' : e.kind}
        </text>
        <text x={size / 2} y={e.kind === 'CTF' ? size * 0.76 : size * 0.7} textAnchor="middle" fill={v.accent} style={{ font: `700 ${e.event.length > 12 ? size * 0.062 : size * 0.075}px 'JetBrains Mono', monospace`, letterSpacing: '0.08em' }}>
          {e.event.toUpperCase().slice(0, 18)}
        </text>
        <text x={size / 2} y={e.kind === 'CTF' ? size * 0.85 : size * 0.8} textAnchor="middle" fill={v.accent} opacity={0.7} style={{ font: `600 ${size * 0.062}px 'JetBrains Mono', monospace`, letterSpacing: '0.16em' }}>
          {day} {month}
        </text>
        <path d={d} fill={`url(#${id}-g)`} />
      </g>
    </svg>
  );
}

function Back({ c, on }: { c: Club; on: boolean }) {
  const events = eventsFor(c.id);
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => { if (!on) setOpen(null); }, [on]);
  const one = events.length === 1;
  const sel = open !== null ? events[open] : null;
  const sd = sel ? splitDate(sel.date) : null;

  return (
    <div style={{ position: 'absolute', inset: 0, transform: 'rotateY(180deg) translateZ(3px)', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', borderRadius: 16, overflow: 'hidden', background: 'linear-gradient(165deg, #1c1d20 0%, #111114 62%)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.09)' }}>
      <div aria-hidden style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.035) 0.8px, transparent 0.9px)', backgroundSize: '6px 6px' }} />
      <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 36, background: `linear-gradient(180deg, ${LIME}, #93d42c)` }} />
      <div aria-hidden style={{ position: 'absolute', top: 16, left: '50%', width: 52, height: 11, marginLeft: -26, borderRadius: 11, background: BG }} />
      <div style={{ position: 'absolute', top: 50, left: 20, right: 20, display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 9, letterSpacing: '0.22em', color: 'rgba(248,250,252,0.42)' }}>
        <span style={{ fontFamily: MONO }}>EVENT LOG</span>
        <span style={{ fontFamily: MONO }}>{String(events.length).padStart(2, '0')} {events.length === 1 ? 'ENTRY' : 'ENTRIES'}</span>
      </div>

      {/* the stickers, slapped on as the card turns over */}
      <div style={{ position: 'absolute', left: 10, right: 10, top: 72, bottom: 38 }}>
        {events.length === 0 && (
          <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: SERIF, fontStyle: 'italic', fontSize: 20, color: 'rgba(248,250,252,0.5)' }}>First entry soon.</div>
        )}
        {events.map((e, k) => {
          const slot = one ? { x: 0.5, y: 0.44, r: -7 } : SLOTS[k % SLOTS.length];
          const size = one ? 164 : events.length > 4 ? 96 : STICKER;
          return (
            <motion.button
              key={`${e.event}-${e.date}`}
              data-sticker
              type="button"
              aria-label={`${e.event}, ${e.date}: open`}
              onClick={(ev) => { ev.stopPropagation(); setOpen(k); }}
              initial={false}
              animate={on && open === null ? { scale: 1, opacity: 1, rotate: slot.r } : { scale: open === k ? 1.15 : 0.4, opacity: 0, rotate: slot.r + (open === k ? 0 : 30) }}
              whileHover={{ scale: 1.07, rotate: slot.r * 0.4, y: -4 }}
              transition={{ type: 'spring', stiffness: 380, damping: 16, delay: on && open === null ? 0.32 + k * 0.12 : 0 }}
              style={{ position: 'absolute', left: `calc(${slot.x * 100}% - ${size / 2}px)`, top: `calc(${slot.y * 100}% - ${size / 2}px)`, width: size, height: size, padding: 0, minHeight: 0, background: 'none', border: 0, cursor: 'pointer', zIndex: k + 1, pointerEvents: open === null ? 'auto' : 'none' }}
            >
              <Sticker e={e} k={k} size={size} />
            </motion.button>
          );
        })}
      </div>

      {/* one sticker's story */}
      <AnimatePresence>
        {sel && sd && (
          <motion.div
            key="story"
            data-sticker
            onClick={(ev) => ev.stopPropagation()}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.45, ease: E }}
            style={{ position: 'absolute', left: 20, right: 20, top: 70, bottom: 38, display: 'flex', flexDirection: 'column', cursor: 'default' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <motion.div initial={{ rotate: -30, scale: 0.6 }} animate={{ rotate: -8, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }} style={{ flexShrink: 0 }}>
                <Sticker e={sel} k={open!} size={70} />
              </motion.div>
              <div>
                {sel.tag && <div style={{ fontFamily: MONO, fontSize: 9, fontWeight: 700, letterSpacing: '0.2em', color: LIME }}>{sel.tag}</div>}
                <div style={{ fontFamily: MONO, fontSize: 9.5, letterSpacing: '0.14em', marginTop: 4, color: 'rgba(248,250,252,0.55)' }}>{sd.day} {sd.month} {sd.year}</div>
              </div>
            </div>
            <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: sel.event.length > 14 ? 28 : 34, lineHeight: 0.98, letterSpacing: '-0.04em', color: TXT, marginTop: 16 }}>{sel.event}</div>
            <div style={{ alignSelf: 'flex-start', marginTop: 10, fontFamily: MONO, fontSize: 9.5, fontWeight: 600, letterSpacing: '0.16em', padding: '3px 8px', border: `1px solid ${LIME}`, color: LIME }}>{sel.role.toUpperCase()}</div>
            <p style={{ margin: '14px 0 0', fontFamily: SANS, fontSize: 14, lineHeight: 1.55, color: 'rgba(248,250,252,0.8)' }}>{sel.what}</p>
            {sel.on && <div style={{ marginTop: 10, fontFamily: MONO, fontSize: 9, letterSpacing: '0.2em', color: 'rgba(248,250,252,0.45)' }}>RAN ON · {sel.on.toUpperCase()}</div>}
            <button
              type="button"
              onClick={(ev) => { ev.stopPropagation(); setOpen(null); }}
              style={{ marginTop: 'auto', alignSelf: 'flex-start', minHeight: 0, padding: '6px 0', background: 'none', border: 0, fontFamily: MONO, fontSize: 9.5, letterSpacing: '0.2em', color: LIME, cursor: 'pointer' }}
            >
              ← ALL STICKERS
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div style={{ position: 'absolute', left: 20, right: 20, bottom: 14, display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 9, letterSpacing: '0.2em', color: 'rgba(248,250,252,0.35)' }}>
        <span style={{ fontFamily: MONO }}>{open === null && events.length ? 'TAP A STICKER' : ''}</span>
        <span style={{ fontFamily: MONO }}>TURN BACK ↻</span>
      </div>
    </div>
  );
}

/** A card with thickness: the faces, turned by `flipped`, with a pointer tilt. */
function Card({ c, flipped, tilt, gloss }: { c: Club; flipped: boolean; tilt: { x: number; y: number }; gloss: number }) {
  // which face is showing: switched halfway through the turn (phone browsers don't reliably hide a turned face's contents)
  const [backShown, setBackShown] = useState(flipped);
  useEffect(() => {
    const t = setTimeout(() => setBackShown(flipped), 230);
    return () => clearTimeout(t);
  }, [flipped]);
  const face = (show: boolean): React.CSSProperties => ({ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', visibility: show ? 'visible' : 'hidden' });
  return (
    <motion.div
      animate={{ rotateY: (flipped ? 180 : 0) + tilt.x * 14, rotateX: -tilt.y * 10 }}
      transition={{ type: 'spring', stiffness: 120, damping: 16 }}
      style={{ position: 'relative', width: CW, height: CH, transformStyle: 'preserve-3d' }}
    >
      {/* the plastic's core, between the two printed faces: seen edge-on as the card turns */}
      <div aria-hidden style={{ position: 'absolute', inset: 0, borderRadius: 16, background: '#2a2a2f', transform: 'translateZ(-1.5px)' }} />
      <div style={face(!backShown)}><Front c={c} gloss={gloss} /></div>
      <div style={face(backShown)}><Back c={c} on={backShown} /></div>
    </motion.div>
  );
}

/* ───────── a pass on its lanyard ───────── */
function Lanyard({ c, i, len, inView, onFocus, hidden }: { c: Club; i: number; len: number; inView: boolean; onFocus: () => void; hidden: boolean }) {
  const strapL = useRef<HTMLDivElement>(null);
  const strapR = useRef<HTMLDivElement>(null);
  const hang = useRef<HTMLDivElement>(null);
  const turn = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const fine = useMediaQuery('(pointer: fine)');
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [gloss, setGloss] = useState(0.5);
  // a1: the strap's swing from above; a2: the card's swing on its clip. Both in radians from vertical.
  const S = useRef({ a1: 0, v1: 0, pv: 0, a2: 0, v2: 0, drag: false, moved: 0, lastA: 0, lastT: 0 });

  useEffect(() => {
    if (!inView) return;
    const s = S.current;
    s.a1 = (i ? -1 : 1) * 0.16;
    s.a2 = (i ? -1 : 1) * 0.3;
    const L1 = len, Lc = CH * 0.55 + CLIP_H;
    const g = 2400; // px/s²
    let last = performance.now(), raf = 0, glossLast = 0;
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(0.025, (now - last) / 1000);
      last = now;
      let acc1 = 0;
      if (!s.drag) {
        acc1 = -(g / L1) * Math.sin(s.a1) - s.v1 * 1.1 + Math.sin(s.a2 - s.a1) * 1.2; // the card's weight tugs the strap
        s.v1 += acc1 * dt;
        s.a1 += s.v1 * dt;
      } else {
        acc1 = (s.v1 - s.pv) / Math.max(dt, 1e-3); // your hand pushes the clip
      }
      s.pv = s.v1;
      // the card on its pivot: gravity, plus the clip being pushed sideways under it
      const xacc = L1 * acc1;
      const acc2 = (-g * Math.sin(s.a2) - xacc * Math.cos(s.a2)) / Lc - s.v2 * 2.2;
      s.v2 += acc2 * dt;
      s.a2 += s.v2 * dt;
      s.a2 = Math.max(-1.2, Math.min(1.2, s.a2));

      // where the clip is, below the middle of the V
      const cx = Math.sin(s.a1) * L1, cy = Math.cos(s.a1) * L1;
      for (const [el, sx] of [[strapL.current, -SPREAD], [strapR.current, SPREAD]] as const) {
        if (!el) continue;
        const dx = cx - sx, dy = cy + 60; // the straps start 60px above the stage
        el.style.height = `${Math.hypot(dx, dy)}px`;
        el.style.transform = `translate(${sx}px, -60px) rotate(${-Math.atan2(dx, dy)}rad)`;
      }
      // the card's 3D twist follows its motion, and a slow lazy turn of the lanyard
      const yaw = s.v2 * 9 + Math.sin(now / 2100 + i * 2) * 5;
      if (hang.current) hang.current.style.transform = `translate(${cx}px, ${cy}px) rotate(${s.a2}rad)`;
      if (turn.current) turn.current.style.transform = `rotateY(${yaw}deg)`;
      if (shadow.current) shadow.current.style.transform = `translate(${cx + Math.sin(s.a2) * Lc * 0.6 + 26}px, ${cy + CH * 0.6 + 40}px) rotate(${s.a2}rad)`;
      if (now - glossLast > 40) { glossLast = now; setGloss(0.5 + Math.sin(s.a2) * 0.9 + yaw / 60); }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, len, i]);

  // dragging: the clip follows your hand (the strap swings to it), the card trails behind
  const stage = useRef<HTMLDivElement>(null);
  const onDown = (e: React.PointerEvent) => {
    // a press on a sticker is the sticker's: no swing, and the card doesn't turn
    if ((e.target as HTMLElement).closest('[data-sticker]')) return;
    const s = S.current;
    s.drag = true;
    s.moved = 0;
    s.lastA = s.a1;
    s.lastT = performance.now();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const s = S.current;
    if (fine) {
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      setTilt({ x: ((e.clientX - r.left) / r.width - 0.5), y: ((e.clientY - r.top) / r.height - 0.5) });
    }
    if (!s.drag || !stage.current) return;
    const r = stage.current.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - r.top;
    const a = Math.max(-0.9, Math.min(0.9, Math.atan2(dx, Math.max(60, dy - CH * 0.35))));
    const now = performance.now();
    s.moved += Math.abs(a - s.a1);
    s.v1 = (a - s.lastA) / Math.max(0.008, (now - s.lastT) / 1000);
    s.lastA = s.a1 = a;
    s.lastT = now;
  };
  const onUp = (e?: React.PointerEvent) => {
    const s = S.current;
    if (!s.drag) return;
    s.drag = false;
    if ((e?.target as HTMLElement | undefined)?.closest?.('[data-sticker]')) return;
    if (s.moved < 0.03) {
      s.v1 = 0;
      if (fine) setFlipped((f) => !f);
      else onFocus();
    }
  };

  return (
    <motion.div
      initial={{ y: -900 }}
      animate={{ y: inView ? 0 : -900 }}
      transition={{ type: 'spring', stiffness: 55, damping: 9, mass: 1.1, delay: 0.1 + i * 0.25 }}
      ref={stage}
      style={{ position: 'relative', width: CW + 40, height: len + CLIP_H + CH + 40, visibility: hidden ? 'hidden' : 'visible' }}
    >
      <div style={{ position: 'absolute', left: '50%', top: 0, width: 0, height: 0 }}>
        {/* the shadow on the wall behind */}
        <div ref={shadow} aria-hidden style={{ position: 'absolute', left: -CW / 2, top: -CH / 2, width: CW, height: CH, borderRadius: 24, background: 'rgba(0,0,0,0.55)', filter: 'blur(26px)', pointerEvents: 'none' }} />
        {/* the ribbon: two printed straps, the club's logo and name repeating, a low-poly print by the clasp */}
        {[strapL, strapR].map((ref, k) => (
          <div
            key={k}
            ref={ref}
            aria-hidden
            style={{
              position: 'absolute', left: -RIB / 2, top: 0, width: RIB, transformOrigin: `${RIB / 2}px 0`, overflow: 'hidden',
              background: `linear-gradient(90deg, rgba(0,0,0,0.32), rgba(255,255,255,0.06) 22%, rgba(255,255,255,0.0) 55%, rgba(0,0,0,0.28)), ${c.ribbon}`,
              boxShadow: '0 6px 14px rgba(0,0,0,0.5)',
            }}
          >
            {/* the print, running along the strap; it reads the other way on the other strap, as on a real lanyard */}
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 124, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26, transform: k ? 'rotate(180deg)' : 'none' }}>
              {Array.from({ length: 4 }, (_, n) => (
                <div key={n} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                  <img src={c.logo} alt="" draggable={false} style={{ width: 20, height: 20, objectFit: 'contain', borderRadius: 3, transform: 'rotate(90deg)' }} />
                  <span style={{ writingMode: 'vertical-rl', fontFamily: SANS, fontWeight: 800, fontSize: 13, letterSpacing: '0.12em', color: '#F8FAFC', whiteSpace: 'nowrap', lineHeight: 1 }}>{c.strap}</span>
                  <span style={{ writingMode: 'vertical-rl', fontFamily: MONO, fontSize: 6.5, letterSpacing: '0.22em', color: LIME, whiteSpace: 'nowrap', lineHeight: 1 }}>TECH TEAM · DSCE</span>
                </div>
              ))}
            </div>
            {/* the low-poly print at the bottom of the strap, where it runs into the clasp */}
            <svg width={RIB} height="120" viewBox="0 0 34 120" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, bottom: 0, display: 'block' }}>
              {Array.from({ length: 22 }, (_, t) => {
                const r = (n: number) => ((Math.sin((t + 1) * 12.9898 * (n + 1) + k * 7) * 43758.5453) % 1 + 1) % 1;
                const y = 20 + r(1) * 100, x = r(2) * 34;
                const fill = r(3) < 0.28 ? LIME : r(3) < 0.62 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.25)';
                return <polygon key={t} points={`${x},${y} ${x + 10 + r(4) * 14},${y + 6 + r(5) * 10} ${x - 4 + r(6) * 10},${y + 14 + r(7) * 12}`} fill={fill} opacity={0.35 + (y / 120) * 0.65} />;
              })}
            </svg>
          </div>
        ))}

        {/* the clip and the card hang from the bottom of the V */}
        <div ref={hang} style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, willChange: 'transform' }}>
          {/* the hardware: a black crimp where the straps meet, a swivel, a gunmetal lobster clasp */}
          <div aria-hidden style={{ position: 'absolute', left: -21, top: -14, width: 42, height: 26, borderRadius: 3, background: 'linear-gradient(180deg, #2a2a2e, #0d0d0f 60%, #1b1b1e)', boxShadow: '0 3px 6px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.12)' }} />
          <svg aria-hidden width="40" height="66" viewBox="0 0 40 66" style={{ position: 'absolute', left: -20, top: 8, overflow: 'visible' }}>
            <defs>
              <linearGradient id={`gun-${c.id}`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#2c2e33" /><stop offset="0.45" stopColor="#8c9098" /><stop offset="0.7" stopColor="#4a4d54" /><stop offset="1" stopColor="#24262a" />
              </linearGradient>
            </defs>
            {/* swivel */}
            <rect x="15" y="0" width="10" height="9" rx="2" fill={`url(#gun-${c.id})`} />
            <circle cx="20" cy="13" r="4.5" fill="none" stroke={`url(#gun-${c.id})`} strokeWidth="2.6" />
            {/* the clasp body, and its spring gate */}
            <path d="M20 18 C33 22 34 46 24 58 C21 62 15 62 12 58 C8 52 9 44 13 40" fill="none" stroke={`url(#gun-${c.id})`} strokeWidth="5" strokeLinecap="round" />
            <path d="M13 40 C10 33 12 24 20 18" fill="none" stroke="#5d6067" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M22 20 C29 24 30 40 25 50" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          {/* the card, with its slot on the hook */}
          <div
            role="button"
            tabIndex={0}
            aria-label={`${c.name}: ${c.roles[0].role}. Activate to turn over.`}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (fine) setFlipped((f) => !f); else onFocus(); } }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={() => onUp()}
            onPointerLeave={() => setTilt({ x: 0, y: 0 })}
            style={{ position: 'absolute', left: -CW / 2, top: CLIP_H - 26, perspective: 1100, cursor: 'grab', touchAction: 'pan-y' }}
          >
            <div ref={turn} style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}>
              <motion.div layoutId={`pass-${c.id}`} style={{ borderRadius: 16, transformStyle: 'preserve-3d' }}>
                <Card c={c} flipped={flipped} tilt={tilt} gloss={gloss} />
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function Community() {
  const sec = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const [focusFlipped, setFocusFlipped] = useState(false);
  const compact = useMediaQuery('(max-width: 767px)');

  useEffect(() => {
    const el = sec.current;
    if (!el) return;
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { setInView(true); io.disconnect(); } }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!focus) { setFocusFlipped(false); return; }
    const t = setTimeout(() => setFocusFlipped(true), 520);
    return () => clearTimeout(t);
  }, [focus]);
  const focused = CLUBS.find((c) => c.id === focus);
  const [vw, setVw] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1440));
  useEffect(() => {
    const f = () => setVw(window.innerWidth);
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  // desktop: side by side at full size; phones: one above the other, as large as the screen allows
  const scale = compact ? Math.min(1, (vw - 24) / (CW + 40)) : 1;
  const lens = CLUBS.map((c) => (compact ? 150 : c.strapLen));
  const GAP_STACK = 90; // room for the next lanyard to come down between the passes
  const stageH = (k: number) => lens[k] + CLIP_H + CH + 40;
  const areaH = compact
    ? CLUBS.reduce((sum, _, k) => sum + stageH(k), 0) + GAP_STACK * (CLUBS.length - 1) + 20
    : Math.max(...lens) + CLIP_H + CH + 60;

  return (
    <section ref={sec} id="community" aria-label="On campus" style={{ position: 'relative', zIndex: 10, background: BG, color: TXT, overflow: 'hidden', padding: 'clamp(5rem, 9vw, 8rem) 0 clamp(3rem, 6vw, 5rem)' }}>
      <div style={{ textAlign: 'center', position: 'relative', zIndex: 2 }}>
        <motion.div initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} style={{ display: 'inline-flex', alignItems: 'center', gap: 12, fontFamily: MONO, fontSize: 10, letterSpacing: '0.28em', color: 'rgba(248,250,252,0.4)' }}>
          <span style={{ color: LIME, fontSize: 12 }}>◈</span>
          <span style={{ fontFamily: MONO }}>ON CAMPUS · DSCE</span>
        </motion.div>
        <h2 style={{ margin: '18px 0 0', lineHeight: 0.98 }}>
          <motion.span initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9, ease: E }} style={{ display: 'block', fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 'clamp(2.1rem, 4.6vw, 4.1rem)', letterSpacing: '-0.035em', textTransform: 'uppercase' }}>
            Off the clock,
          </motion.span>
          <motion.span initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9, delay: 0.1, ease: E }} style={{ display: 'block', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 400, fontSize: 'clamp(2.3rem, 5vw, 4.5rem)', letterSpacing: '-0.015em', color: LIME }}>
            still building.
          </motion.span>
        </h2>
      </div>

      {/* the same facts, for screen readers */}
      <ul className="sr-only">
        {CLUBS.map((c) => <li key={c.id}>{c.name}: {c.roles.map((h) => `${h.role}, ${h.when}`).join('; ')}{eventsFor(c.id).map((e) => `. ${e.event} (${e.date}): ${e.what}`).join('')}</li>)}
      </ul>

      {/* the passes, hanging from above; the straps fade in from out of frame */}
      <div style={{ position: 'relative', height: areaH * scale, marginTop: 'clamp(-40px, -2vw, -10px)', WebkitMaskImage: 'linear-gradient(180deg, transparent 0, #000 120px)', maskImage: 'linear-gradient(180deg, transparent 0, #000 120px)' }}>
        <div aria-hidden style={{ position: 'absolute', left: '50%', top: '30%', width: 900, height: 700, marginLeft: -450, borderRadius: '50%', background: 'radial-gradient(circle, rgba(163,230,53,0.09), transparent 62%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', left: '50%', top: 0, transform: `translateX(-50%) scale(${scale})`, transformOrigin: 'top center', display: 'flex', flexDirection: compact ? 'column' : 'row', gap: compact ? GAP_STACK : 'clamp(40px, 7vw, 120px)', alignItems: compact ? 'center' : 'flex-start' }}>
          {CLUBS.map((c, i) => (
            <Lanyard key={c.id} c={c} i={i} len={lens[i]} inView={inView} hidden={focus === c.id} onFocus={() => setFocus(c.id)} />
          ))}
        </div>
      </div>

      {/* phones: the pass in focus */}
      <AnimatePresence>
        {focused && (
          <motion.div
            key="focus"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setFocus(null)}
            style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(5,5,6,0.84)', backdropFilter: 'blur(10px)', display: 'grid', placeItems: 'center' }}
          >
            <motion.div layoutId={`pass-${focused.id}`} onClick={(e) => { e.stopPropagation(); if (!(e.target as HTMLElement).closest('[data-sticker]')) setFocusFlipped((f) => !f); }} style={{ perspective: 1100, borderRadius: 16, transformStyle: 'preserve-3d' }} transition={{ type: 'spring', stiffness: 160, damping: 20 }}>
              <Card c={focused} flipped={focusFlipped} tilt={{ x: 0, y: 0 }} gloss={0.5} />
            </motion.div>
            <div style={{ position: 'absolute', bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))', fontFamily: MONO, fontSize: 10, letterSpacing: '0.24em', color: 'rgba(248,250,252,0.45)' }}>TAP OUTSIDE TO CLOSE</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
