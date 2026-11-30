/**
 * HERO — Black silk, stitched
 *
 * The first screen is a sheet of dark silk in a real cloth simulation (Verlet
 * particles + distance constraints), rendered in three.js with a satin sheen.
 * Soft pleats flow through it corner to corner (after the Velvet hero), and
 * everything on it is sewn in with lime thread: the name, the roles, the
 * résumé. The print is a canvas texture, redrawn only while something on it
 * is being stitched.
 *
 * Loader: the silk lies perfectly flat and still in the dark. A needle of lime
 *   light runs across it and stitches DARSHIL, then NATHWANI, a counter riding
 *   beside it. At 100 the thread pulls tight, and then the surprise: the
 *   fabric bursts into its flowing pleats as the room lights up.
 * Hover:  the silk lifts under the cursor; a lime light follows it.
 * Drag:   grab and pull the silk; let go and it settles back into the pleats.
 * Roles:  hover one and the silk gathers toward it while its work is sewn in
 *         beside it, stitch by stitch; move away and the thread unpicks.
 * Résumé: stitched top right; hover pulls the thread tight; click downloads.
 * Egg:    pull too hard for too long and a thread snaps; the rip is sewn shut and a
 *         message is stitched in (shuffled, no repeats). Tear a letter of the name and
 *         it's stitched over for the rest of the visit; tear it again and it comes off,
 *         leaving the letter glowing beneath. Each stage has its own sarcastic messages.
 */
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import * as THREE from 'three';
import Navbar from '../Navbar';
import { markSiteReady, markHeroVisited, hasHeroVisited } from '../../lib/siteReady';
import { deviceTier, rememberLite, watchFrames } from '../../lib/gpuTier';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { downloadResume, EMAIL } from './shared';

const BG = '#0A0A0B';
const TXT = '#F8FAFC';
const LIME = '#A3E635';
const MONO = "'JetBrains Mono', monospace";
const EASE = [0.22, 1, 0.36, 1] as const;
const COUNT_MS = 3500;

const ROLES: { n: string; label: string; work: string; x: number; y: number; mx: number; my: number }[] = [
  // x, y: where the role is sewn (fraction of the screen); mx, my: phones
  { n: '01', label: 'AI Engineer', work: 'Drishti-AI · Disha AI · Pravaah AI · Kara-AI', x: 0.6, y: 0.2, mx: 0.4, my: 0.28 },
  { n: '02', label: 'Researcher', work: 'IEEE TENCON 2026 · Drishti-AI, published', x: 0.74, y: 0.36, mx: 0.06, my: 0.36 },
  { n: '03', label: 'Full-stack Developer', work: 'Indian Chess Academy · Velvet Academy · Retro Portfolio', x: 0.06, y: 0.36, mx: 0.3, my: 0.45 },
  { n: '04', label: 'Mobile App Developer', work: 'Crickraft AMS · StrengthKraft · Raahi', x: 0.56, y: 0.57, mx: 0.06, my: 0.54 },
  { n: '05', label: 'Software Engineer', work: 'Saarthi · NETRA · Siddhi AI', x: 0.16, y: 0.6, mx: 0.36, my: 0.63 },
  { n: '06', label: 'Freelance Developer', work: 'Velvet Academy · client sites, shipped solo', x: 0.06, y: 0.74, mx: 0.06, my: 0.72 },
];
const EGGS = [
  'Easy. It’s silk.',
  'Careful, that’s hand-stitched.',
  'Okay, you’re strong.',
  'Mended. Try again?',
  'That thread had a family.',
  'Silk remembers.',
  'Patched it. Don’t tell anyone.',
  'The needle never sleeps.',
  'Gentle hands, please.',
  'Torn and sewn in two seconds.',
  'You found the seam.',
  'Every thread counts.',
  'Stitch count: one more.',
  'Still pulling? The work is below ↓',
  'This silk is dry-clean only, by the way.',
  'Strong grip. Noted for the handshake.',
  'Relax. It’s a website, not a tug of war.',
  'Fixed. I’m basically a tailor now.',
  'Long day? Same. Go easy on the silk.',
  'It’s fabric, not a stress ball.',
  'Wow. Such strength. Much tear.',
  'I’ll add it to the repair bill.',
  'Sewn. Again. Like nothing happened.',
  'You know there’s a scroll wheel, right?',
  'The silk would like to file a complaint.',
  'Impressive. Useless, but impressive.',
  'Thread: 0. You: 1. Me: sewing.',
  'Careful, you might actually find the projects.',
  'Pulling won’t make me reply faster.',
  'Every tear makes the needle stronger.',
  'Okay, okay. You win this round.',
  'Did you come here to read or to rip?',
];
/** A letter of the name torn the first time: it gets stitched over. */
const SCAR_EGGS = [
  'Be careful next time.',
  'Well, that escalated quickly.',
  'Stitched it. You’re welcome.',
  'Ah, a hands-on visitor. I like it.',
  'Did that feel good? Be honest.',
  'That letter did nothing to you.',
  'Great, now it has a scar. Thanks.',
  'Names are delicate. Mine especially.',
  'Bold move, tearing someone’s name.',
  'I spent hours on that letter.',
  'Cool. Very cool. Totally fine.',
  'Patched. Try not to make it a habit.',
  'Hey, that’s my name.',
  'One more pull and it’s coming off. Just saying.',
  'You know this is a portfolio, right?',
  'Sure, pull the name. Why not.',
  'That’s going on your permanent record.',
  'I can see you smiling.',
  'Stitched. We’ll pretend that didn’t happen.',
  'Was the résumé button too far away?',
  'Fixed it. Again. For free.',
  'My name has feelings, you know.',
  'Thorough. Recruiters love thorough.',
  'Sewn back. Don’t get any ideas.',
];
/** The same letter torn again: it comes off, and a glowing one is left behind. */
const OFF_EGGS = [
  'Now you’re happy?',
  'There. You broke it. Proud?',
  'Fantastic. Truly. Bravo.',
  'And this is why we can’t have nice things.',
  'I warned you. Nobody ever listens.',
  'You really wanted that one, huh.',
  'Congrats, you now own one letter.',
  'Cool, I’ll just spell it wrong now.',
  'It glows now. Happy?',
  'Another one bites the dust.',
  'Put that on your résumé.',
  'Fine. Take it. I didn’t need it anyway.',
  'My mom picked that letter, you know.',
  'Gone. Like my patience.',
  'Hope it was worth it.',
  'Okay, that does look kind of cool.',
  'RIP, little letter.',
  'You’ve unlocked: guilt.',
  'Smooth. Very smooth vandalism.',
  'Somewhere, a font designer just cried.',
  'That letter had a family.',
  'Well, that’s gone forever. Or until you refresh.',
];
/** A letter that has already come off. */
const GONE_EGGS = [
  'It’s gone. Let it go.',
  'You can’t tear light. Nice try.',
  'Still pulling? There’s nothing there.',
  'That letter has left the building.',
  'Persistent, aren’t you?',
  'It’s not coming back. Well, maybe on refresh.',
  'Grieving takes time. Take yours.',
  'You’re pulling on a memory.',
  'Beating a dead letter here.',
  'Nope. Nothing left to break.',
  'It’s just glow now. Glow doesn’t tear.',
  'Okay, you’re officially committed to this.',
  'The hole is fine. Leave the hole alone.',
  'Have you tried scrolling down? There’s stuff there.',
  'Pull all you want. Physics says no.',
];
/** Every letter of the name is off. */
const ALL_GONE_EGGS = ['Nothing left. You must be so proud.', 'All glow, no name. Hope you’re happy.', 'Refresh and I’ll sew it all back. Reluctantly.'];
/** Lines for particular letters, for when it's stitched over and when it comes off. Each stage happens once a visit. */
const LETTER_EGGS: Record<string, { scar: string[]; off: string[] }> = {
  // DARSHIL
  '0-0': {
    scar: ['D for Damaged. Thanks.', 'D for Delicate. Clearly.', 'The D took one for the team.'],
    off: ['No D. Just ARSHIL now. Who’s that?', 'The D has left. It said it needed space.', 'Without the D, it’s a whole new person.'],
  },
  '0-1': {
    scar: ['A for Audacity.', 'A for “Ah, okay then.”', 'The A will remember this.'],
    off: ['There goes the A. Grade pending.', 'The A has officially retired.', 'No A. DRSHIL. Vowels are overrated anyway.'],
  },
  '0-2': {
    scar: ['R for Really?', 'R for Repair. Again.', 'The R is fine. Shaken, but fine.'],
    off: ['Lost the R. Darshil is now pirate-free.', 'No R. DASHIL. Sounds speedy.', 'The R rolled away.'],
  },
  '0-3': {
    scar: ['S for Seriously?', 'S for Stitched. Obviously.', 'The S hissed at you. Just so you know.'],
    off: ['No S. DARHIL. Sounds like a sneeze.', 'The S slithered off.', 'S gone. Bless you.'],
  },
  '0-4': {
    scar: ['H for How dare you.', 'H for Handle with care.', 'The H is holding on. Barely.'],
    off: ['The H is gone. Silent now, like in “hour”.', 'No H. DARSIL. Very Italian.', 'H has left the chat.'],
  },
  '0-5': {
    scar: ['I felt that.', 'I is okay. Thanks for asking.', 'Careful, that’s the I in Darshil.'],
    off: ['You took the I. Now there’s no me in Darshil.', 'No I. DARSHL. Hard to pronounce, easy to forget.', 'The I has stepped out.'],
  },
  '0-6': {
    scar: ['L for… we’ll call it Lucky.', 'L for Leave it.', 'The L is hanging in there.'],
    off: ['Took the L. Literally.', 'No L. DARSHI. Cute, actually.', 'The L fell. Gravity always wins.'],
  },
  // NATHWANI
  '1-0': {
    scar: ['N for Nope.', 'N for Needle time.', 'The first N. Bold opening move.'],
    off: ['First N down. There’s a spare, don’t get ideas.', 'No N. ATHWANI. Sounds like a planet.', 'The N has left. The other N is nervous.'],
  },
  '1-1': {
    scar: ['A for Absolutely not.', 'The A is tougher than it looks.', 'A for Again? Really?'],
    off: ['One A gone. There’s another one. I see you looking.', 'No A. NTHWANI. Still recognisable. Barely.', 'The A has been evicted.'],
  },
  '1-2': {
    scar: ['T for Tear. Very on brand.', 'T for Tailor. Me. Again.', 'The T is fine. Just a little tense.'],
    off: ['No T. Hope you didn’t want tea.', 'The T has been taken. Tea-rrible.', 'T gone. NAHWANI. Sounds relaxing.'],
  },
  '1-3': {
    scar: ['H for Hands off.', 'H for Hmm.', 'The H will need a minute.'],
    off: ['Lost the H. NATWANI. Close enough?', 'The H has hopped off.', 'No H. Silent, just like in “honest”.'],
  },
  '1-4': {
    scar: ['W for Why.', 'W for Wobbly now.', 'The W took a hit. It’s doing well, considering.'],
    off: ['Took the W. The only W you’re getting today.', 'No W. NATHANI. Honestly, not bad.', 'W gone. That’s a win for you, I guess.'],
  },
  '1-5': {
    scar: ['The other A? Thorough.', 'A for Also? Okay.', 'The second A says hi. Through gritted teeth.'],
    off: ['Another A gone. You have a type.', 'The second A followed the first.', 'No A. NATHWNI. Vowels are in short supply now.'],
  },
  '1-6': {
    scar: ['The second N. You found the spare.', 'N for Not again.', 'The spare N is now the stitched N.'],
    off: ['No N. NATHWAI. Sounds like a beach.', 'There goes the spare N.', 'N gone. NATHWAI. Book me a ticket.'],
  },
  '1-7': {
    scar: ['I felt that one too.', 'The last letter. You went all the way.', 'I is stitched. I is fine. Probably.'],
    off: ['Took the I. Now it’s all about you.', 'No I. NATHWAN. Sounds like a warrior.', 'The last I has left the building.'],
  },
};
/** Hidden achievements: a whole word, or the whole name, torn off. Each once a visit. */
const ACHIEVEMENTS = {
  first: { glyph: 'D', riddle: 'A first name, undone.', title: 'First name basis', text: 'Achievement unlocked: First name basis. Except there’s no first name.' },
  last: { glyph: 'N', riddle: 'Family, removed.', title: 'Family matters', text: 'Achievement unlocked: Family matters. You took the surname.' },
  both: { glyph: 'DN', riddle: 'Become no one.', title: 'Anonymous', text: 'Achievement unlocked: Anonymous. Who am I now?' },
};
export type AchievementId = keyof typeof ACHIEVEMENTS;
const unlocked = new Set<AchievementId>();
const ORDER: AchievementId[] = ['first', 'last', 'both'];
/** What the visitor has discovered: 0 nothing, 1 dragged, 2 tore the silk, 3 stitched a letter, 4 tore a letter off. */
let discovered = 0;
export type TearKind = 'plain' | 'scar' | 'off' | 'gone';
const HINTS = ['Nothing here is just for looking.', 'Every thread has a limit.', 'Some threads matter more than others.', 'Scars rarely hold twice.', 'What’s left of a name?'];
/** How each letter of the name has been treated, for the rest of the visit: 0 whole, 1 stitched over, 2 off. */
const LETTERS = ['DARSHIL', 'NATHWANI'];
const scars = LETTERS.map((w) => [...w].map(() => ({ lvl: 0, at: -1e9 })));
const LETTER = { sewFrom: 150, sewMs: 1000, offMs: 1100, egg: 1300 };
/** Timing of the snap, in ms from the moment the thread breaks (negative: still straining). */
const STRAIN_MS = 350;
const SEW_FROM = 600;
const SEW_MS = 1300;
const EGG_FROM = 1800;

const OVER = 1.1; // the sheet is a little larger than the screen, so its pinned edges sit off-screen
const WORLD_H = 10;
const FOV = 30;
/** How strongly stitched thread stands up and a torn-out letter sinks in. */
const BUMP = 7;

/** A finger, even when a phone in desktop mode reports it as a mouse. */
const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
const isTouch = (e: { pointerType: string }) => e.pointerType !== 'mouse' || coarse;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeBack = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

type Box = { x: number; y: number; w: number; h: number };
type PrintState = {
  load: number; // 0..1 how far the needle has stitched the name
  set: number; // 0..1 the thread pulled tight: the name in its final print
  roles: number; // 0..1 the roles sewn in
  work: number[]; // 0..1 per role: its work sewn in
  resume: number; // 0..1 the résumé sewn in
  tight: number; // 0..1 résumé thread pulled tight (hover)
  egg: { text: string; p: number; from: number } | null;
  /** The thread under your hand: x, y in texture px; t in ms from the break (t < 0 while it strains). */
  snap: { x: number; y: number; t: number } | null;
  /** Now, for the letters' own animations (stitching over, coming off). */
  now: number;
};

/* ───────── confetti, for the hidden achievements ───────── */
function confetti(cv: HTMLCanvasElement, light: boolean) {
  const dpr = light ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
  const W = cv.clientWidth, H = cv.clientHeight;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const c = cv.getContext('2d')!;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const colors = [LIME, '#D9F99D', '#F2F2EE', '#84CC16', '#ECFCCB'];
  const N = light ? 70 : 160;
  const ps = Array.from({ length: N }, (_, i) => {
    const side = i % 2 ? 1 : -1; // two bursts, from the lower corners toward the middle
    const a = -Math.PI / 2 + side * (-0.25 - Math.random() * 0.55);
    const v = (0.55 + Math.random() * 0.55) * Math.min(H, 900) * 0.0021;
    return {
      x: side < 0 ? W * 0.08 : W * 0.92, y: H * 0.95,
      vx: Math.cos(a) * v * 1000, vy: Math.sin(a) * v * 1000,
      w: 5 + Math.random() * 6, h: 8 + Math.random() * 10,
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 12, wob: Math.random() * 6.28,
      col: colors[i % colors.length], thread: Math.random() < 0.25,
    };
  });
  let last = performance.now();
  const t0 = last;
  let raf = 0;
  const step = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    const age = (now - t0) / 1000;
    c.clearRect(0, 0, W, H);
    c.globalAlpha = age < 2.6 ? 1 : Math.max(0, 1 - (age - 2.6) / 0.8);
    for (const p of ps) {
      p.vy += 900 * dt;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += (p.vx + Math.sin(age * 6 + p.wob) * 30) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.fillStyle = p.col;
      c.strokeStyle = p.col;
      if (p.thread) {
        // a loose bit of lime thread
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(-p.h * 0.6, 0);
        c.quadraticCurveTo(0, p.w * 0.8, p.h * 0.6, 0);
        c.stroke();
      } else {
        c.scale(1, Math.cos(age * 8 + p.wob));
        c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      c.restore();
    }
    if (age < 3.4) raf = requestAnimationFrame(step);
    else c.clearRect(0, 0, W, H);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

/* ───────── the print: the fabric's texture, with everything stitched into it ───────── */
function makePrint(W: number, H: number, compact: boolean, lite: boolean) {
  const TW = lite ? 1536 : 2048;
  const TH = Math.round((TW * H) / W);
  const s = TW / (W * OVER); // screen px → texture px
  const X = (sx: number) => (0.5 + (sx / W - 0.5) / OVER) * TW;
  const Y = (sy: number) => (0.5 + (sy / H - 0.5) / OVER) * TH;
  const toScreenX = (tx: number) => ((tx / TW - 0.5) * OVER + 0.5) * W;
  const toScreenY = (ty: number) => ((ty / TH - 0.5) * OVER + 0.5) * H;

  // the plain silk, drawn once: near-black, a faint woven grain, the four-zone cross
  const base = document.createElement('canvas');
  base.width = TW;
  base.height = TH;
  const b = base.getContext('2d')!;
  b.fillStyle = '#17171b';
  b.fillRect(0, 0, TW, TH);
  for (let i = 0; i < 26000; i++) {
    b.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.12)';
    b.fillRect(Math.random() * TW, Math.random() * TH, 1.4, 1.4);
  }
  for (let y = 0; y < TH; y += 3) {
    b.fillStyle = 'rgba(255,255,255,0.008)';
    b.fillRect(0, y, TW, 1);
  }
  b.fillStyle = 'rgba(248,250,252,0.07)';
  b.fillRect(0, Y(H / 2), TW, Math.max(1, s));
  b.fillRect(X(W / 2), 0, Math.max(1, s), TH);

  const c = document.createElement('canvas');
  c.width = TW;
  c.height = TH;
  const g = c.getContext('2d')! as CanvasRenderingContext2D & { letterSpacing?: string };
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = lite ? 4 : 8;

  const pad = compact ? 18 : Math.min(44, Math.max(20, W * 0.026));
  // each name is sized to fill its zone: as wide as it may go, but never taller than a share of the screen
  // (so a landscape phone or a short window keeps room for the roles)
  const fit = (weight: number, text: string, spacing: number, maxW: number, maxH: number) => {
    g.font = `${weight} 100px 'Inter Tight', sans-serif`;
    g.letterSpacing = `${spacing * 100}px`;
    const w100 = g.measureText(text).width;
    return Math.min((maxW / w100) * 100, maxH);
  };
  const short = H < 560;
  const f1 = fit(800, 'DARSHIL', -0.06, compact ? W - pad * 2 : Math.min(W * 0.6, 1280), H * (short ? 0.24 : 0.2)) * s;
  const f2 = fit(900, 'NATHWANI', -0.045, compact ? W - pad * 2 : Math.min(W * 0.62, 1300), H * (short ? 0.22 : 0.18)) * s;
  const rf = (compact ? 9.5 : W < 1100 ? 10 : 11) * s;
  const wf = (compact ? 10 : 12) * s;
  const ff = (compact ? 18 : W < 1100 ? 22 : 28) * s;
  const resumeAt = { x: X(W - pad), y: Y(compact ? 16 : pad) + ff * 0.95 };
  // on phones DARSHIL sits under the résumé instead of beside it
  const nameA = { x: X(pad), y: Y(compact ? 16 : pad) + (compact ? ff * 2.1 : 0) + f1 * 0.78 };
  const nameB = { x: X(W - pad), y: Y(H - (compact ? 56 : pad + 40)) };

  const fontA = `800 ${f1}px 'Inter Tight', sans-serif`;
  const fontB = `900 ${f2}px 'Inter Tight', sans-serif`;
  const fontR = `800 ${ff}px 'Inter Tight', sans-serif`;
  const widthOf = (font: string, spacing: number, text: string) => {
    g.font = font;
    g.letterSpacing = `${spacing}px`;
    return g.measureText(text).width;
  };
  const wA = widthOf(fontA, -0.06 * f1, 'DARSHIL');
  const wB = widthOf(fontB, -0.045 * f2, 'NATHWANI');
  const wR = widthOf(fontR, 0.06 * ff, 'RÉSUMÉ ↓');

  /** Reveal a run of text left to right, as if being sewn; the needle is the leading edge. */
  const sew = (x0: number, w: number, top: number, bottom: number, prog: number, draw: () => void) => {
    if (prog <= 0) return;
    g.save();
    g.beginPath();
    g.rect(x0 - 12 * s, top, (w + 24 * s) * prog, bottom - top);
    g.clip();
    draw();
    g.restore();
  };
  const needleDot = (x: number, y: number) => {
    const r = 9 * s;
    const grd = g.createRadialGradient(x, y, 0, x, y, r * 3);
    grd.addColorStop(0, 'rgba(230,255,190,1)');
    grd.addColorStop(0.25, 'rgba(163,230,53,0.8)');
    grd.addColorStop(1, 'rgba(163,230,53,0)');
    g.fillStyle = grd;
    g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  };
  const dash = (len: number, tight: number) => (tight >= 0.999 ? [] : [len, Math.max(0.01, len * 0.75 * (1 - tight))]);

  /* ── the name, letter by letter: where each sits, so one can be stitched over or come off ── */
  const nameSpec = [
    { font: fontA, f: f1, spacing: -0.06 * f1, start: nameA.x, base: nameA.y, outline: false },
    { font: fontB, f: f2, spacing: -0.045 * f2, start: nameB.x - wB, base: nameB.y, outline: true },
  ];
  const letters = LETTERS.map((word, n) => {
    const sp = nameSpec[n];
    g.font = sp.font;
    g.letterSpacing = `${sp.spacing}px`;
    return [...word].map((ch, i) => {
      const x = sp.start + g.measureText(word.slice(0, i)).width;
      const w = g.measureText(word.slice(0, i + 1)).width - (x - sp.start);
      return { ch, x, w, top: sp.base - sp.f * 0.8, bottom: sp.base + sp.f * 0.06 };
    });
  });
  // a small scratch canvas: a letter's shape is used as a mask for stitches, the bare silk, or the glow
  const lc = document.createElement('canvas');
  const lg = lc.getContext('2d')! as CanvasRenderingContext2D & { letterSpacing?: string };
  const lpad = 24 * s;
  type Place = { dx: number; dy: number; rot: number; scale: number; alpha: number };
  const letterSize = (n: number, i: number) => {
    const L = letters[n][i];
    return { ox: L.x - lpad, oy: L.top - lpad, cw: Math.ceil(L.w + lpad * 2 + nameSpec[n].f * 0.2), chh: Math.ceil(L.bottom - L.top + lpad * 2) };
  };
  const mc = document.createElement('canvas');
  const mg = mc.getContext('2d')! as typeof lg;
  /** Paint freely, then keep only what falls inside one letter's shape (widened by a stroke), and lay it on dst. */
  const inLetter = (n: number, i: number, paint: (c: CanvasRenderingContext2D) => void, widen: number, place?: Place, dst: CanvasRenderingContext2D = g) => {
    const sp = nameSpec[n], L = letters[n][i];
    const { ox, oy, cw, chh } = letterSize(n, i);
    for (const cv of [lc, mc]) if (cv.width < cw || cv.height < chh) { cv.width = Math.max(cv.width, cw); cv.height = Math.max(cv.height, chh); }
    // the mask: the letter's shape
    mg.setTransform(1, 0, 0, 1, 0, 0);
    mg.clearRect(0, 0, mc.width, mc.height);
    mg.font = sp.font;
    mg.letterSpacing = '0px';
    mg.textAlign = 'left';
    mg.textBaseline = 'alphabetic';
    mg.fillStyle = '#fff';
    mg.strokeStyle = '#fff';
    mg.lineJoin = 'round';
    mg.fillText(L.ch, L.x - ox, sp.base - oy);
    if (widen > 0) { mg.lineWidth = widen; mg.strokeText(L.ch, L.x - ox, sp.base - oy); }
    // the paint, then cut to the mask in one step
    lg.setTransform(1, 0, 0, 1, 0, 0);
    lg.globalCompositeOperation = 'source-over';
    lg.globalAlpha = 1;
    lg.shadowBlur = 0;
    lg.setLineDash([]);
    lg.clearRect(0, 0, lc.width, lc.height);
    lg.translate(-ox, -oy);
    paint(lg);
    lg.setTransform(1, 0, 0, 1, 0, 0);
    lg.globalAlpha = 1;
    lg.shadowBlur = 0;
    lg.globalCompositeOperation = 'destination-in';
    lg.drawImage(mc, 0, 0);
    lg.globalCompositeOperation = 'source-over';
    if (!place) { dst.drawImage(lc, 0, 0, cw, chh, ox, oy, cw, chh); return; }
    const cx = L.x + L.w / 2, cy = (L.top + L.bottom) / 2;
    dst.save();
    dst.globalAlpha = place.alpha;
    dst.translate(cx + place.dx, cy + place.dy);
    dst.rotate(place.rot);
    dst.scale(place.scale, place.scale);
    dst.drawImage(lc, 0, 0, cw, chh, ox - cx, oy - cy, cw, chh);
    dst.restore();
  };
  const fillAll = (c: CanvasRenderingContext2D, n: number, i: number, style: string | CanvasGradient) => {
    const { ox, oy, cw, chh } = letterSize(n, i);
    c.fillStyle = style;
    c.fillRect(ox, oy, cw, chh);
  };
  /**
   * Cross-stitches over a letter, sewn column by column up to p (0..1); returns where the needle is.
   * 'color': a lime thread with a shadow under it and light on its top edge. 'bump': its height, for the lighting.
   */
  const crossStitch = (c: CanvasRenderingContext2D, n: number, i: number, p: number, mode: 'color' | 'bump') => {
    const L = letters[n][i];
    const cs = Math.max(5 * s, nameSpec[n].f * (compact ? 0.1 : 0.075));
    const cols = Math.ceil((L.w + cs) / cs), rows = Math.ceil((L.bottom - L.top + cs) / cs);
    const upto = p * cols * rows;
    c.lineCap = 'round';
    let k = 0, nx = L.x, ny = L.top;
    for (let col = 0; col < cols; col++)
      for (let row = 0; row < rows; row++, k++) {
        if (k >= upto) return { x: nx, y: ny };
        const r2 = col % 2 ? rows - 1 - row : row; // the needle runs up one column and down the next
        const x = L.x - cs * 0.3 + col * cs, y = L.top - cs * 0.3 + r2 * cs;
        const h = cs * 0.36;
        const seg = (ox = 0, oy = 0) => {
          c.beginPath();
          c.moveTo(x - h + ox, y - h + oy); c.lineTo(x + h + ox, y + h + oy);
          c.moveTo(x + h + ox, y - h + oy); c.lineTo(x - h + ox, y + h + oy);
        };
        if (mode === 'bump') {
          c.strokeStyle = '#d0d0d0';
          c.lineWidth = cs * 0.3;
          seg(); c.stroke();
          c.strokeStyle = '#fff';
          c.lineWidth = cs * 0.14;
          seg(); c.stroke();
        } else {
          c.strokeStyle = 'rgba(0,0,0,0.45)';
          c.lineWidth = cs * 0.34;
          seg(cs * 0.13, cs * 0.18); c.stroke();
          c.strokeStyle = 'rgba(0,0,0,0.75)';
          c.lineWidth = cs * 0.27;
          seg(cs * 0.07, cs * 0.1); c.stroke();
          c.strokeStyle = '#6E9F22';
          c.lineWidth = cs * 0.21;
          seg(); c.stroke();
          c.strokeStyle = LIME;
          c.lineWidth = cs * 0.13;
          seg(-cs * 0.01, -cs * 0.015); c.stroke();
          c.strokeStyle = 'rgba(242,255,214,0.9)';
          c.lineWidth = cs * 0.045;
          seg(-cs * 0.035, -cs * 0.045); c.stroke();
        }
        nx = x; ny = y;
      }
    return null;
  };
  /** Where a letter came off: the silk is cut clean away (the scene shows the glowing letter behind it). */
  const holeWiden = (n: number) => (nameSpec[n].outline ? 5 * s : 4 * s);
  const drawHole = (n: number, i: number) => {
    const sp = nameSpec[n], L = letters[n][i];
    g.save();
    g.font = sp.font;
    g.letterSpacing = '0px';
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.lineJoin = 'round';
    // the cut edge: a soft dark rim on the silk around the hole, then loose fibres across it
    g.strokeStyle = 'rgba(0,0,0,0.75)';
    g.shadowColor = 'rgba(0,0,0,0.9)';
    g.shadowBlur = sp.f * 0.06;
    g.lineWidth = holeWiden(n) + sp.f * 0.05;
    g.strokeText(L.ch, L.x, sp.base);
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(185,185,176,0.55)';
    g.lineWidth = holeWiden(n) + 5 * s;
    g.setLineDash([0.9 * s, 2.2 * s]);
    g.strokeText(L.ch, L.x, sp.base);
    g.setLineDash([]);
    g.restore();
    // and the hole itself: transparent, so the sheet really has a gap there
    g.save();
    g.globalCompositeOperation = 'destination-out';
    inLetter(n, i, (c) => fillAll(c, n, i, '#000'), holeWiden(n));
    g.restore();
  };
  /** The letter glowing on its own, for the layer behind the silk. */
  const glowPiece = (n: number, i: number) => {
    const sp = nameSpec[n], L = letters[n][i];
    const { ox, oy, cw, chh } = letterSize(n, i);
    const pc = document.createElement('canvas');
    pc.width = cw;
    pc.height = chh;
    const pg = pc.getContext('2d')! as typeof lg;
    pg.translate(-ox, -oy);
    pg.font = sp.font;
    pg.letterSpacing = '0px';
    pg.textAlign = 'left';
    pg.textBaseline = 'alphabetic';
    const grd = pg.createLinearGradient(0, L.top, 0, L.bottom);
    grd.addColorStop(0, '#EEFFD0');
    grd.addColorStop(1, LIME);
    pg.fillStyle = grd;
    pg.shadowColor = 'rgba(163,230,53,1)';
    pg.shadowBlur = sp.f * 0.2;
    pg.fillText(L.ch, L.x, sp.base);
    pg.shadowBlur = sp.f * 0.07;
    pg.fillText(L.ch, L.x, sp.base);
    return { canvas: pc, cx: toScreenX(ox + cw / 2), cy: toScreenY(oy + chh / 2), w: cw / s, h: chh / s };
  };
  /** The letter as it was, on its own piece of silk, stitches and all: what falls away. */
  const letterPiece = (n: number, i: number) => {
    const sp = nameSpec[n], L = letters[n][i];
    const { ox, oy, cw, chh } = letterSize(n, i);
    const pc = document.createElement('canvas');
    pc.width = cw;
    pc.height = chh;
    const pg = pc.getContext('2d')! as typeof lg;
    pg.translate(-ox, -oy);
    inLetter(n, i, (c) => {
      fillAll(c, n, i, sp.outline ? '#17171b' : '#F2F2EE');
      crossStitch(c, n, i, 1, 'color');
    }, holeWiden(n) * 0.6, undefined, pg);
    if (sp.outline) {
      pg.font = sp.font;
      pg.letterSpacing = '0px';
      pg.textAlign = 'left';
      pg.textBaseline = 'alphabetic';
      pg.strokeStyle = LIME;
      pg.lineWidth = (compact ? 1.6 : 2.2) * s;
      pg.strokeText(L.ch, L.x, sp.base);
    }
    return { canvas: pc, cx: toScreenX(ox + cw / 2), cy: toScreenY(oy + chh / 2), w: cw / s, h: chh / s };
  };

  /* the height of the print, for the lighting: stitched thread stands up, a torn-out letter sinks in */
  const BS = lite ? 0.33 : 0.5;
  const bc = document.createElement('canvas');
  bc.width = Math.round(TW * BS);
  bc.height = Math.round(TH * BS);
  const bg = bc.getContext('2d')!;
  const bump = new THREE.CanvasTexture(bc);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, bc.width, bc.height);
  let bumpKey = '';
  const drawBump = (now: number, moving: boolean) => {
    const key = scars.map((w) => w.map((x) => x.lvl).join('')).join('|') + (moving ? `@${Math.round(now / (lite ? 90 : 33))}` : '');
    if (key === bumpKey) return;
    bumpKey = key;
    bg.setTransform(1, 0, 0, 1, 0, 0);
    bg.filter = 'none';
    bg.fillStyle = '#808080';
    bg.fillRect(0, 0, bc.width, bc.height);
    bg.setTransform(BS, 0, 0, BS, 0, 0);
    scars.forEach((word, n) =>
      word.forEach((sc, i) => {
        if (sc.lvl === 1) {
          const p = clamp01((now - sc.at - LETTER.sewFrom) / LETTER.sewMs);
          bg.filter = `blur(${Math.max(0.4, 0.7 * s * BS)}px)`;
          inLetter(n, i, (c) => { crossStitch(c, n, i, p, 'bump'); }, nameSpec[n].outline ? 2.4 * s : 0, undefined, bg);
        } else if (sc.lvl === 2) {
          bg.filter = `blur(${Math.max(1, 2.4 * s * BS)}px)`;
          inLetter(n, i, (c) => fillAll(c, n, i, '#3a3a3a'), holeWiden(n), undefined, bg);
        }
      }),
    );
    bg.filter = 'none';
    bump.needsUpdate = true;
  };

  const stitched = new Map<string, HTMLCanvasElement>();
  /** Lays the letters' scars over the name; true while something is still moving. */
  const drawScars = (now: number) => {
    let moving = false;
    scars.forEach((word, n) =>
      word.forEach((sc, i) => {
        if (!sc.lvl) return;
        const age = now - sc.at;
        if (sc.lvl === 1) {
          const p = clamp01((age - LETTER.sewFrom) / LETTER.sewMs);
          let nd: { x: number; y: number } | null = null;
          const key = `${n}-${i}`;
          const done = stitched.get(key);
          if (p >= 1 && done) {
            const { ox, oy } = letterSize(n, i);
            g.drawImage(done, ox, oy);
            return;
          }
          inLetter(n, i, (c) => { nd = crossStitch(c, n, i, p, 'color'); }, nameSpec[n].outline ? 2.4 * s : 0);
          if (p >= 1) {
            const { cw, chh } = letterSize(n, i);
            const keep = document.createElement('canvas');
            keep.width = cw;
            keep.height = chh;
            keep.getContext('2d')!.drawImage(lc, 0, 0, cw, chh, 0, 0, cw, chh);
            stitched.set(key, keep);
          }
          if (p < 1) {
            moving = true;
            const d = nd as { x: number; y: number } | null;
            if (d) needleDot(d.x, d.y);
          }
          return;
        }
        // off: the letter has fallen away (the scene drops it in 3D) and left a real hole in the silk
        drawHole(n, i);
      }),
    );
    drawBump(now, moving);
    return moving;
  };

  const draw = (st: PrintState) => {
    g.globalAlpha = 1;
    g.drawImage(base, 0, 0);
    g.strokeStyle = LIME;
    g.lineCap = 'round';

    // DARSHIL: a lime running stitch, then, pulled tight, solid white
    const pA = clamp01(st.load / 0.5);
    g.font = fontA;
    g.letterSpacing = `${-0.06 * f1}px`;
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    sew(nameA.x, wA, nameA.y - f1, nameA.y + f1 * 0.3, pA, () => {
      if (st.set < 1) {
        g.globalAlpha = 1 - st.set;
        g.setLineDash(dash(10 * s, st.set));
        g.lineWidth = 2.4 * s;
        g.strokeText('DARSHIL', nameA.x, nameA.y);
      }
      if (st.set > 0) {
        g.globalAlpha = st.set;
        g.fillStyle = '#F2F2EE';
        g.fillText('DARSHIL', nameA.x, nameA.y);
      }
      g.globalAlpha = 1;
    });
    if (pA > 0 && pA < 1) needleDot(nameA.x + wA * pA, nameA.y - f1 * 0.36);

    // NATHWANI: the running stitch pulls tight into a solid lime outline
    const pB = clamp01((st.load - 0.5) / 0.5);
    g.font = fontB;
    g.letterSpacing = `${-0.045 * f2}px`;
    g.textAlign = 'right';
    sew(nameB.x - wB, wB, nameB.y - f2, nameB.y + f2 * 0.3, pB, () => {
      g.setLineDash(dash(10 * s, st.set));
      g.lineWidth = (compact ? 1.6 : 2.2) * s;
      g.strokeText('NATHWANI', nameB.x, nameB.y);
    });
    if (pB > 0 && pB < 1) needleDot(nameB.x - wB + wB * pB, nameB.y - f2 * 0.36);
    g.setLineDash([]);

    // what's been done to the name's letters this visit: stitched over, or off with a glow beneath
    const moving = st.load >= 1 && drawScars(st.now);

    // the roles, sewn in one after another; hovering one sews its work in beside it
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    ROLES.forEach((r, i) => {
      const p = clamp01(st.roles * 1.7 - i * 0.14);
      if (p <= 0) return;
      const x = X((compact ? r.mx : r.x) * W), y = Y((compact ? r.my : r.y) * H);
      g.letterSpacing = `${0.16 * rf}px`;
      g.font = `500 ${rf}px 'JetBrains Mono', monospace`;
      const lw = rf * 4.3 + g.measureText(r.label.toUpperCase()).width;
      const hot = st.work[i];
      sew(x, lw, y - rf, y + rf, p, () => {
        g.letterSpacing = '0px';
        g.font = `400 ${rf * 1.3}px 'JetBrains Mono', monospace`;
        g.fillStyle = LIME;
        g.fillText('+', x, y);
        g.letterSpacing = `${0.16 * rf}px`;
        g.font = `500 ${rf}px 'JetBrains Mono', monospace`;
        g.fillStyle = 'rgba(248,250,252,0.3)';
        g.fillText(r.n, x + rf * 1.5, y);
        g.fillStyle = `rgba(${Math.round(248 - 85 * hot)},${Math.round(250 - 20 * hot)},${Math.round(252 - 199 * hot)},${0.72 + 0.28 * hot})`;
        g.fillText(r.label.toUpperCase(), x + rf * 4.3, y);
      });
      if (hot > 0) {
        // the work: lime type with a running stitch sewn under it, the needle leading
        g.letterSpacing = `${0.06 * wf}px`;
        g.font = `500 ${wf}px 'JetBrains Mono', monospace`;
        const ww = g.measureText(r.work).width;
        const wx = Math.max(X(pad), Math.min(x + rf * 4.3, X(W - pad) - ww));
        const wy = y + rf * 2.3;
        sew(wx, ww, wy - wf, wy + wf * 1.4, hot, () => {
          g.fillStyle = LIME;
          g.fillText(r.work, wx, wy);
          g.setLineDash([5 * s, 4 * s]);
          g.lineWidth = 1.4 * s;
          g.beginPath();
          g.moveTo(wx, wy + wf * 0.95);
          g.lineTo(wx + ww, wy + wf * 0.95);
          g.stroke();
          g.setLineDash([]);
        });
        if (hot < 1) needleDot(wx + ww * hot, wy + wf * 0.95);
      }
    });

    // RÉSUMÉ ↓, top right: a running stitch; hover pulls it tight and it fills
    if (st.resume > 0) {
      g.font = fontR;
      g.letterSpacing = `${0.06 * ff}px`;
      g.textAlign = 'right';
      g.textBaseline = 'alphabetic';
      sew(resumeAt.x - wR, wR, resumeAt.y - ff * 1.2, resumeAt.y + ff * 0.6, st.resume, () => {
        g.setLineDash(dash(8 * s, st.tight));
        g.lineWidth = 2.2 * s;
        g.strokeText('RÉSUMÉ ↓', resumeAt.x, resumeAt.y);
        g.setLineDash([]);
        if (st.tight > 0) {
          g.globalAlpha = st.tight;
          g.fillStyle = LIME;
          g.fillText('RÉSUMÉ ↓', resumeAt.x, resumeAt.y);
          g.globalAlpha = 1;
        }
        // a stitched underline
        g.setLineDash([7 * s, 5 * s]);
        g.lineWidth = 1.6 * s;
        g.beginPath();
        g.moveTo(resumeAt.x - wR, resumeAt.y + ff * 0.35);
        g.lineTo(resumeAt.x, resumeAt.y + ff * 0.35);
        g.stroke();
        g.setLineDash([]);
      });
      if (st.resume < 1) needleDot(resumeAt.x - wR + wR * st.resume, resumeAt.y + ff * 0.35);
    }

    // the snap: a thread pulls taut and glows, pings apart, the silk gapes, a needle cross-stitches it shut
    if (st.snap) {
      const { x, y, t } = st.snap;
      const half = (compact ? 70 : 120) * s;
      g.save();
      g.translate(x, y);
      g.rotate(-0.12);
      g.setLineDash([]);
      g.lineCap = 'round';
      if (t < 0) {
        const k = clamp01(1 + t / STRAIN_MS);
        g.shadowColor = LIME;
        g.shadowBlur = 22 * s * k;
        g.strokeStyle = `rgba(${Math.round(163 + 67 * k)},${Math.round(230 + 25 * k)},${Math.round(53 + 137 * k)},${0.5 + 0.5 * k})`;
        g.lineWidth = (2.8 - 1.4 * k) * s; // it thins as it strains
        g.beginPath();
        g.moveTo(-half, 0);
        g.lineTo(half, 0);
        g.stroke();
      } else {
        const r = easeOut(clamp01(t / 500));
        const sewP = clamp01((t - SEW_FROM) / SEW_MS);
        const fade = 1 - clamp01((t - 3400) / 1200);
        // the gap: a jagged rip with a faint lime glow from behind the cloth
        const open = r * (1 - sewP * 0.8) * fade;
        if (open > 0.01) {
          const N = 18;
          const jag = (i: number) => 0.6 + 0.4 * Math.abs(Math.sin(i * 2.7) * 0.6 + Math.sin(i * 7.3) * 0.4);
          g.beginPath();
          for (let i = 0; i <= N; i++) {
            const u = i / N;
            g.lineTo(-half + u * half * 2, -9 * s * open * Math.sin(Math.PI * u) * jag(i));
          }
          for (let i = N; i >= 0; i--) {
            const u = i / N;
            g.lineTo(-half + u * half * 2, 9 * s * open * Math.sin(Math.PI * u) * jag(i + 5));
          }
          g.closePath();
          g.shadowColor = LIME;
          g.shadowBlur = 16 * s * open;
          g.fillStyle = 'rgba(5,5,6,0.96)';
          g.fill();
          g.shadowBlur = 0;
          g.strokeStyle = `rgba(163,230,53,${0.35 * open})`;
          g.lineWidth = 1 * s;
          g.stroke();
        }
        // the snapped ends recoil and curl, then are taken up by the repair
        const endA = (1 - sewP) * fade;
        if (endA > 0.01) {
          g.strokeStyle = `rgba(163,230,53,${endA})`;
          g.lineWidth = 1.6 * s;
          const e = half * (0.08 + 0.45 * r);
          g.beginPath();
          g.moveTo(-half, 0);
          g.quadraticCurveTo(-e * 1.6, 0, -e, -16 * s * r);
          g.moveTo(half, 0);
          g.quadraticCurveTo(e * 1.6, 0, e, 16 * s * r);
          g.stroke();
        }
        // the repair: cross-stitches sewn left to right, the needle leading
        if (sewP > 0) {
          const M = compact ? 7 : 11;
          const cs = 7 * s;
          g.strokeStyle = `rgba(163,230,53,${fade})`;
          g.lineWidth = 1.8 * s;
          g.beginPath();
          for (let i = 0; i < M; i++) {
            const u = i / (M - 1);
            if (u > sewP) break;
            const cx = -half * 0.85 + u * half * 1.7;
            g.moveTo(cx - cs, -cs);
            g.lineTo(cx + cs, cs);
            g.moveTo(cx + cs, -cs);
            g.lineTo(cx - cs, cs);
          }
          g.stroke();
          if (sewP < 1) needleDot(-half * 0.85 + sewP * half * 1.7, 0);
        }
      }
      g.restore();
    }

    // the easter egg: a message stitched across the middle
    if (st.egg && st.egg.p > 0) {
      // as large as it may be, but always fitting the screen (long lines on a phone shrink)
      let ef = (compact ? 22 : Math.min(54, W * 0.034)) * s;
      g.font = `800 ${ef}px 'Inter Tight', sans-serif`;
      g.letterSpacing = `${-0.02 * ef}px`;
      const room = (W - pad * 2) * s * 0.92 - ef * 1.2;
      const w0 = g.measureText(st.egg.text).width;
      if (w0 > room) {
        ef *= room / w0;
        g.font = `800 ${ef}px 'Inter Tight', sans-serif`;
        g.letterSpacing = `${-0.02 * ef}px`;
      }
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const ew = g.measureText(st.egg.text).width;
      const ex = X(W / 2), ey = Y(H / 2);
      // a dark patch first, so it reads over the cross
      g.fillStyle = 'rgba(15,15,18,0.9)';
      g.fillRect(ex - ew / 2 - ef * 0.6, ey - ef * 0.9, (ew + ef * 1.2) * st.egg.p, ef * 1.8);
      sew(ex - ew / 2, ew, ey - ef, ey + ef, st.egg.p, () => {
        g.setLineDash([7 * s, 5 * s]);
        g.lineWidth = 2 * s;
        g.strokeText(st.egg!.text, ex, ey);
        g.setLineDash([]);
      });
      if (st.egg.p < 1) needleDot(ex - ew / 2 + ew * st.egg.p, ey);
    }

    tex.needsUpdate = true;
    return moving;
  };

  // where the needle is during the loader, in screen px
  const needle = (load: number) => {
    const pA = clamp01(load / 0.5), pB = clamp01((load - 0.5) / 0.5);
    if (load < 0.5) return { x: toScreenX(nameA.x + wA * pA), y: toScreenY(nameA.y - f1 * 0.36) };
    return { x: toScreenX(nameB.x - wB + wB * pB), y: toScreenY(nameB.y - f2 * 0.36) };
  };

  // hit areas, in screen px
  g.letterSpacing = `${0.16 * rf}px`;
  g.font = `500 ${rf}px 'JetBrains Mono', monospace`;
  const roleBoxes: Box[] = ROLES.map((r) => {
    const lw = (rf * 4.3 + g.measureText(r.label.toUpperCase()).width) / s;
    const x = (compact ? r.mx : r.x) * W, y = (compact ? r.my : r.y) * H;
    return { x: x - 10, y: y - 16, w: lw + 20, h: 32 };
  });
  // generous: well past the letters on every side, and never under a 56px finger target
  const rPadX = compact ? 20 : 28, rPadY = compact ? 18 : 22;
  // measure the ink exactly as it's drawn (right-aligned, letter-spaced), not the advance width
  g.font = fontR;
  g.letterSpacing = `${0.06 * ff}px`;
  g.textAlign = 'right';
  const mR = g.measureText('RÉSUMÉ ↓');
  const inkL = resumeAt.x - Math.max(wR, mR.actualBoundingBoxLeft) - 0.08 * ff * 8; // + slack for the spacing
  const inkR = resumeAt.x + Math.max(0, mR.actualBoundingBoxRight);
  const rL = toScreenX(inkL) - rPadX, rR = Math.min(W, toScreenX(inkR) + rPadX);
  const rh = Math.max(56, (ff * 1.6) / s + rPadY * 2);
  const rcy = toScreenY(resumeAt.y - ff * 0.25);
  const resumeBox: Box = { x: rL, y: Math.max(0, rcy - rh / 2), w: rR - rL, h: rh };

  // the résumé's ink on flat silk, in screen px (the scene tracks where the cloth actually carries it)
  const resumeInk = { l: toScreenX(inkL), r: toScreenX(inkR), t: toScreenY(resumeAt.y - ff * 1.05), b: toScreenY(resumeAt.y + ff * 0.5), padX: rPadX, padY: rPadY };

  /** Which letter of the name (if any) a texture point falls on; generous, so a pull near a letter counts. */
  const whichLetter = (tx: number, ty: number) => {
    for (let n = 0; n < letters.length; n++) {
      const sp = nameSpec[n];
      for (let i = 0; i < letters[n].length; i++) {
        const L = letters[n][i];
        if (tx >= L.x && tx < L.x + L.w && ty >= L.top - sp.f * 0.1 && ty <= L.bottom + sp.f * 0.25) return { n, i };
      }
    }
    return null;
  };

  return { tex, bump, draw, needle, roleBoxes, resumeBox, resumeInk, whichLetter, letterPiece, glowPiece, X, Y };
}

/* ───────── flowing pleats (after the Velvet hero's silk) ─────────
 * A few well-spaced soft pleats run corner to corner. Each waves along its
 * length while a swell travels down it, so the fabric seems to flow from the
 * top-left to the bottom-right and start over. They shape the cloth's resting
 * surface, so the simulation (and everything stitched on it) rides them.
 */
function ridge(d: number, w: number) {
  const x = d < 0 ? d / (w * 0.6) : d / (w * 1.4);
  return Math.exp(-x * x);
}
function pleat(u: number, v: number, t: number, off: number, amp: number, w: number, ph: number, sp: number) {
  const wave = 0.34 * Math.sin(v * 0.9 - t * sp + ph) + 0.12 * Math.sin(v * 2.1 - t * sp * 1.4 + ph * 1.7);
  const swell = 0.62 + 0.38 * Math.sin(v * 0.75 - t * sp * 1.1 + ph);
  return amp * swell * ridge(u - off - wave, w);
}
function pleatHeight(u: number, v: number, t: number) {
  return (
    pleat(u, v, t, 0.0, 0.62, 0.42, 0.0, 0.3) +
    pleat(u, v, t, 1.15, 0.38, 0.3, 1.9, 0.26) +
    pleat(u, v, t, -1.1, 0.4, 0.32, 3.7, 0.28) +
    pleat(u, v, t, 2.25, 0.3, 0.26, 5.1, 0.24) +
    pleat(u, v, t, -2.2, 0.3, 0.26, 0.9, 0.27) +
    0.05 * Math.sin(u * 0.9 + v * 0.3 - t * 0.1)
  );
}

/* ───────── the scene ───────── */
type SilkOpts = {
  compact: boolean;
  still: boolean;
  onPlay: () => void;
  getLoad: () => number;
  onNeedle: (x: number, y: number) => void;
  /** Coming back to / within the session: skip the loader, show it already stitched. */
  instant: boolean;
  /** Weak GPU: a coarser cloth, one physics pass a frame, a plain material, no antialiasing, 1x pixels. */
  lite: boolean;
  /** Where the résumé really is on screen right now, as the cloth moves it. */
  onResumeBox: (b: Box) => void;
  /** A hidden achievement was just unlocked. */
  onAchievement: (id: AchievementId) => void;
  /** The silk was torn: where, and what it did. */
  onTear: (kind: TearKind) => void;
};

function mountSilk(host: HTMLElement, canvas: HTMLCanvasElement, opts: SilkOpts) {
  const W = host.clientWidth;
  const H = host.clientHeight;
  const aspect = W / H;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !opts.lite, alpha: false, powerPreference: opts.lite ? 'low-power' : 'high-performance' });
  renderer.setPixelRatio(opts.lite ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(BG);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, aspect, 0.1, 100);
  camera.position.set(0, 0, WORLD_H / 2 / Math.tan(((FOV / 2) * Math.PI) / 180));

  const worldW = WORLD_H * aspect;
  const PW = worldW * OVER;
  const PH = WORLD_H * OVER;
  const cols = opts.compact ? (opts.lite ? 34 : 56) : opts.lite ? 54 : 96;
  const cell = PW / (cols - 1);
  const rows = Math.max(12, Math.round(PH / cell) + 1);

  const geo = new THREE.PlaneGeometry(PW, PH, cols - 1, rows - 1);
  const attr = geo.attributes.position;
  const n = cols * rows;
  const pos = new Float32Array(attr.array as Float32Array);
  const prev = new Float32Array(pos);
  const rest = new Float32Array(pos);
  const k = new Float32Array(n); // how strongly each point is held to its place
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) k[r * cols + c] = r === 0 || c === 0 || r === rows - 1 || c === cols - 1 ? 0.3 : 0.003;

  // constraints: structural and shear
  const ca: number[] = [], cb: number[] = [], cl: number[] = [];
  const link = (a: number, b: number) => {
    ca.push(a);
    cb.push(b);
    cl.push(Math.hypot(rest[b * 3] - rest[a * 3], rest[b * 3 + 1] - rest[a * 3 + 1]));
  };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c < cols - 1) link(i, i + 1);
      if (r < rows - 1) link(i, i + cols);
      if (c < cols - 1 && r < rows - 1) {
        link(i, i + cols + 1);
        link(i + 1, i + cols);
      }
    }
  const A = Int32Array.from(ca), B = Int32Array.from(cb), L = Float32Array.from(cl);

  const print = makePrint(W, H, opts.compact, opts.lite);
  const mat = opts.lite
    ? new THREE.MeshStandardMaterial({ map: print.tex, bumpMap: print.bump, bumpScale: BUMP, alphaTest: 0.5, roughness: 0.38, metalness: 0.12, side: THREE.DoubleSide })
    : new THREE.MeshPhysicalMaterial({
    map: print.tex,
    bumpMap: print.bump,
    bumpScale: BUMP,
    alphaTest: 0.5,
    roughness: 0.34,
    metalness: 0.1,
    clearcoat: 0.3,
    clearcoatRoughness: 0.45,
    sheen: 0.7,
    sheenRoughness: 0.3,
    sheenColor: new THREE.Color('#dfeec5'),
    side: THREE.DoubleSide,
  });
  scene.add(new THREE.Mesh(geo, mat));

  // a letter torn off falls away as its own piece of silk, tumbling toward you under gravity
  type Piece = { mesh: THREE.Mesh; t0: number; x0: number; y0: number; z0: number; vx: number; spin: number; tilt: number };
  const pieces: Piece[] = [];
  const dropLetter = (ln: number, li: number, time: number) => {
    const lp = print.letterPiece(ln, li);
    const tex = new THREE.CanvasTexture(lp.canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const pg = new THREE.PlaneGeometry((lp.w / W) * worldW, (lp.h / H) * WORLD_H);
    const pm = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, roughness: 0.42, metalness: 0.08 });
    const mesh = new THREE.Mesh(pg, pm);
    const [x0, y0] = toWorld(lp.cx, lp.cy);
    const vi = nearest(x0, y0);
    const z0 = pos[vi * 3 + 2] + 0.04;
    mesh.position.set(x0, y0, z0);
    scene.add(mesh);
    pieces.push({ mesh, t0: time, x0, y0, z0, vx: (Math.random() - 0.5) * 0.9, spin: (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 0.8), tilt: 1.6 + Math.random() * 1.2 });
  };
  // behind a torn-out letter, deeper than the silk: the same letter, glowing
  const GLOW_Z = -1.4;
  const camZ = camera.position.z;
  const glows: { mesh: THREE.Mesh; at: number }[] = [];
  const addGlow = (ln: number, li: number, at: number) => {
    const gp = print.glowPiece(ln, li);
    const tex = new THREE.CanvasTexture(gp.canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    // pushed back, so scaled up and out to sit exactly behind the hole as seen from the camera
    const k = (camZ - GLOW_Z) / camZ;
    const [x, y] = toWorld(gp.cx, gp.cy);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry((gp.w / W) * worldW * k, (gp.h / H) * WORLD_H * k),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }),
    );
    mesh.position.set(x * k, y * k, GLOW_Z);
    scene.add(mesh);
    glows.push({ mesh, at });
  };
  const stepGlows = (time: number) => {
    for (const gl of glows) {
      const m = gl.mesh.material as THREE.MeshBasicMaterial;
      // it comes up after the letter has dropped, and breathes very slowly
      m.opacity = easeOut(clamp01((time - gl.at - 300) / 900)) * (0.9 + 0.1 * Math.sin(time / 900));
    }
  };
  const stepPieces = (time: number) => {
    for (let k = pieces.length - 1; k >= 0; k--) {
      const pc = pieces[k];
      const e = (time - pc.t0) / 1000;
      // it peels up first, then drops
      const peel = Math.min(e, 0.22);
      const fall = Math.max(0, e - 0.22);
      pc.mesh.position.set(pc.x0 + pc.vx * e, pc.y0 + peel * 1.4 - 7.5 * fall * fall, pc.z0 + 2.2 * e);
      pc.mesh.rotation.set(-pc.tilt * e, 0.5 * pc.spin * e, pc.spin * e * 0.6);
      if (e > 2.4) {
        scene.remove(pc.mesh);
        pc.mesh.geometry.dispose();
        const m = pc.mesh.material as THREE.MeshStandardMaterial;
        m.map?.dispose();
        m.dispose();
        pieces.splice(k, 1);
      }
    }
  };

  const ambient = new THREE.AmbientLight(0xffffff, 0.06);
  const key = new THREE.DirectionalLight(0xffffff, 0);
  key.position.set(6, 7, 6.5);
  const lime = new THREE.PointLight(0xa3e635, 0, 26, 1.4);
  scene.add(ambient, key, lime);

  const toWorld = (sx: number, sy: number) => [(sx / W - 0.5) * worldW, (0.5 - sy / H) * WORLD_H] as const;
  const nearest = (wx: number, wy: number) => {
    let best = 0, bd = Infinity;
    for (let i = 0; i < n; i++) {
      const d = (pos[i * 3] - wx) ** 2 + (pos[i * 3 + 1] - wy) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  };

  // the cloth points under the résumé's corners, so its hit area can follow the folds
  const nearestRest = (wx: number, wy: number) => {
    let best = 0, bd = Infinity;
    for (let i = 0; i < n; i++) {
      const d = (rest[i * 3] - wx) ** 2 + (rest[i * 3 + 1] - wy) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  };
  const ink = print.resumeInk;
  const inkPts = [
    [ink.l, ink.t], [ink.r, ink.t], [ink.l, ink.b], [ink.r, ink.b], [(ink.l + ink.r) / 2, ink.t], [(ink.l + ink.r) / 2, ink.b],
  ].map(([x, y]) => nearestRest(...toWorld(x, y)));
  const v3 = new THREE.Vector3();
  let lastResumeBox = '';
  const trackResume = () => {
    let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
    for (const i of inkPts) {
      v3.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).project(camera);
      const sx = ((v3.x + 1) / 2) * W, sy = ((1 - v3.y) / 2) * H;
      l = Math.min(l, sx); r = Math.max(r, sx); t = Math.min(t, sy); b = Math.max(b, sy);
    }
    l -= ink.padX; r = Math.min(W, r + ink.padX);
    const cy = (t + b) / 2, h = Math.max(56, b - t + ink.padY * 2);
    const box = { x: Math.round(l), y: Math.round(Math.max(0, cy - h / 2)), w: Math.round(r - l), h: Math.round(h) };
    const key = `${box.x},${box.y},${box.w},${box.h}`;
    if (key !== lastResumeBox) {
      lastResumeBox = key;
      opts.onResumeBox(box);
    }
  };

  /* input */
  const ptr = { wx: 0, wy: 0, on: false, at: -1e9, down: false, grab: -1, gx: 0, gy: 0, strainAt: 0 };
  const setPtr = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    [ptr.wx, ptr.wy] = toWorld(e.clientX - r.left, e.clientY - r.top);
    ptr.on = window.scrollY < window.innerHeight * 0.3;
    ptr.at = performance.now();
  };
  // touch (including a phone in "desktop mode", which may report a mouse): a swipe scrolls; press and hold to grab
  let hold = 0;
  let holdFrom = { x: 0, y: 0 };
  const grabAt = () => {
    ptr.down = true;
    ptr.grab = nearest(ptr.wx, ptr.wy);
    ptr.gx = rest[ptr.grab * 3];
    ptr.gy = rest[ptr.grab * 3 + 1];
    ptr.strainAt = 0;
    opts.onPlay();
  };
  const onMove = (e: PointerEvent) => {
    if (hold && Math.hypot(e.clientX - holdFrom.x, e.clientY - holdFrom.y) > 10) {
      clearTimeout(hold); // moved before the hold: it's a scroll
      hold = 0;
    }
    setPtr(e);
  };
  const onDown = (e: PointerEvent) => {
    if (!started || e.button !== 0 || (e.target as HTMLElement).closest('a,button,[data-no-grab]')) return;
    setPtr(e);
    if (!ptr.on) return;
    if (isTouch(e)) {
      holdFrom = { x: e.clientX, y: e.clientY };
      clearTimeout(hold);
      hold = window.setTimeout(() => {
        hold = 0;
        grabAt();
        navigator.vibrate?.(8);
      }, 300);
      return;
    }
    grabAt();
  };
  const onUp = () => {
    clearTimeout(hold);
    hold = 0;
    ptr.down = false;
    ptr.grab = -1;
  };
  // while holding the silk, the finger drags it instead of scrolling the page
  const onTouchMove = (e: TouchEvent) => { if (ptr.down) e.preventDefault(); };
  window.addEventListener('pointermove', onMove, { passive: true });
  host.addEventListener('pointerdown', onDown);
  host.addEventListener('touchmove', onTouchMove, { passive: false });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('blur', onUp);

  /* what is stitched, and what it's heading toward */
  const done = opts.still || opts.instant;
  const st: PrintState = { load: done ? 1 : 0, set: done ? 1 : 0, roles: done ? 1 : 0, work: ROLES.map(() => 0), resume: done ? 1 : 0, tight: 0, egg: null, snap: null, now: performance.now() };
  let scarsMoving = false;
  let scarVer = 0;
  let snapAt = -1e9;
  // messages come in a shuffled order and never repeat until all have been seen
  const shuffler = (list: string[]) => {
    let bag: number[] = [];
    let last = -1;
    return () => {
      if (!bag.length) {
        bag = list.map((_, i) => i);
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        if (bag[bag.length - 1] === last) [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
      }
      last = bag.pop()!;
      return list[last];
    };
  };
  const nextEgg = shuffler(EGGS);
  const nextScar = shuffler(SCAR_EGGS);
  const nextOff = shuffler(OFF_EGGS);
  const nextGone = shuffler(GONE_EGGS);
  const nextAllGone = shuffler(ALL_GONE_EGGS);
  // where on the print a point of the sheet (by its rest position) is stitched
  const restToPrint = (rx: number, ry: number) => ({ x: print.X((rx / worldW + 0.5) * W), y: print.Y((0.5 - ry / WORLD_H) * H) });
  let hoverRole = -1;
  let hoverResume = false;
  let eggAt = -1e9;
  let started = done;
  let t0 = done ? -1e9 : 0;
  let depthMul = done ? 1 : 0;
  print.draw(st);
  // letters already torn off earlier in the visit keep their glow behind the silk
  scars.forEach((w, ln) => w.forEach((sc, li) => { if (sc.lvl >= 2) addGlow(ln, li, -1e9); }));

  const start = () => {
    if (started) return;
    started = true;
    t0 = performance.now();
  };

  /* the pleats, in the Velvet hero's units: the sheet's corner-to-corner diagonal, whatever its shape */
  const unit = Math.max(worldW * 0.4, WORLD_H * 0.55);
  const al = Math.hypot(worldW, WORLD_H);
  const along = [worldW / al, -WORLD_H / al];
  const across = [-along[1], along[0]];
  const uMid = (worldW / unit) * across[0] + (WORLD_H / unit) * across[1];
  const depth = unit * 0.5 * 0.78;
  const flow = (t: number) => {
    for (let r = 1; r < rows - 1; r++)
      for (let c = 1; c < cols - 1; c++) {
        const i = r * cols + c;
        const px = ((rest[i * 3] + worldW / 2) / unit) * 2;
        const py = ((rest[i * 3 + 1] + WORLD_H / 2) / unit) * 2;
        const u = px * across[0] + py * across[1] - uMid;
        const v = px * along[0] + py * along[1];
        rest[i * 3 + 2] = pleatHeight(u, v, t) * depth * depthMul;
      }
  };

  // the gathered spot: the silk pinches toward a hovered role or the résumé
  const pinch = { x: 0, y: 0, a: 0 };


  const stepCloth = (time: number) => {
    const hoverR = opts.compact ? 2.2 : 1.7;
    const pr = 1.6;
    for (let i = 0; i < n; i++) {
      const j = i * 3;
      for (let d = 0; d < 3; d++) {
        const p = pos[j + d];
        const v = (p - prev[j + d]) * 0.962;
        prev[j + d] = p;
        pos[j + d] = p + v + (rest[j + d] - p) * k[i];
      }
      if (k[i] < 0.1 && started) {
        // a breath of air, and the silk lifting softly under the cursor
        if (!opts.still) pos[j + 2] += 0.0012 * Math.sin(time * 0.0007 + rest[j] * 0.45 + rest[j + 1] * 0.3);
        if (ptr.on && !ptr.down) {
          const dx = pos[j] - ptr.wx, dy = pos[j + 1] - ptr.wy;
          const d2 = dx * dx + dy * dy;
          if (d2 < hoverR * hoverR) {
            const f = 1 - Math.sqrt(d2) / hoverR;
            pos[j + 2] += 0.012 * f * f;
          }
        }
        if (pinch.a > 0.01) {
          const dx = pinch.x - pos[j], dy = pinch.y - pos[j + 1];
          const d2 = dx * dx + dy * dy;
          if (d2 < pr * pr) {
            const f = (1 - Math.sqrt(d2) / pr) * pinch.a;
            pos[j] += dx * 0.01 * f;
            pos[j + 1] += dy * 0.01 * f;
            pos[j + 2] -= 0.006 * f;
          }
        }
      }
    }
    if (ptr.down && ptr.grab >= 0) {
      const j = ptr.grab * 3;
      pos[j] += (ptr.wx - pos[j]) * 0.35;
      pos[j + 1] += (ptr.wy - pos[j + 1]) * 0.35;
      pos[j + 2] += (1.6 - pos[j + 2]) * 0.25;
    }
    for (let it = 0; it < (opts.lite ? 2 : 4); it++) {
      for (let c = 0; c < L.length; c++) {
        const a = A[c] * 3, b = B[c] * 3;
        const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const f = ((d - L[c]) / d) * 0.5;
        pos[a] += dx * f; pos[a + 1] += dy * f; pos[a + 2] += dz * f;
        pos[b] -= dx * f; pos[b + 1] -= dy * f; pos[b + 2] -= dz * f;
      }
      if (ptr.down && ptr.grab >= 0) {
        const j = ptr.grab * 3;
        pos[j] += (ptr.wx - pos[j]) * 0.5;
        pos[j + 1] += (ptr.wy - pos[j + 1]) * 0.5;
      }
    }
  };

  // pulled too far for too long: the thread under your hand snaps, the silk springs back, and it's sewn shut
  let flash = 0;
  const tear = (time: number) => {
    const j = ptr.grab * 3;
    const cx = pos[j], cy = pos[j + 1];
    const at = restToPrint(ptr.gx, ptr.gy);
    ptr.down = false;
    ptr.grab = -1;
    ptr.strainAt = 0;
    // a slow, heavy spring back: one long ripple out from the break, no jolt
    for (let i = 0; i < n; i++) {
      if (k[i] > 0.1) continue;
      const dx = pos[i * 3] - cx, dy = pos[i * 3 + 1] - cy;
      const d = Math.hypot(dx, dy) || 1e-3;
      const f = Math.exp(-(d * d) / 18);
      const ring = Math.sin(d * 1.1) * Math.exp(-d / 7);
      prev[i * 3] = pos[i * 3] - (dx / d) * 0.1 * f;
      prev[i * 3 + 1] = pos[i * 3 + 1] - (dy / d) * 0.1 * f;
      prev[i * 3 + 2] = pos[i * 3 + 2] + 0.6 * f + 0.22 * ring;
    }
    flash = 1;
    st.snap = { x: at.x, y: at.y, t: 0 };
    snapAt = time;
    // on a letter of the name: the first time it's stitched over, the second time it comes off
    const hit = print.whichLetter(at.x, at.y);
    if (hit) {
      st.snap = null; // the letter's own repair takes over from the plain thread snap
      const sc = scars[hit.n][hit.i];
      scarVer++;
      let text: string;
      const was = sc.lvl;
      if (sc.lvl >= 2) text = nextGone();
      else {
        sc.lvl++;
        sc.at = time;
        if (sc.lvl === 2) {
          dropLetter(hit.n, hit.i, time);
          addGlow(hit.n, hit.i, time);
        }
        const allOff = scars.every((w) => w.every((x) => x.lvl >= 2));
        const own = LETTER_EGGS[`${hit.n}-${hit.i}`];
        const useOwn = own && Math.random() < 0.6;
        const pick = (l: string[]) => l[Math.floor(Math.random() * l.length)];
        text = sc.lvl === 1 ? (useOwn ? pick(own.scar) : nextScar()) : allOff ? nextAllGone() : useOwn ? pick(own.off) : nextOff();
        if (sc.lvl === 2) {
          // a whole word gone, or both: a hidden achievement, once a visit
          const wordOff = (w: number) => scars[w].every((x) => x.lvl >= 2);
          const id: AchievementId | null =
            wordOff(0) && wordOff(1) ? 'both' : wordOff(hit.n) ? (hit.n === 0 ? 'first' : 'last') : null;
          if (id && !unlocked.has(id)) {
            unlocked.add(id);
            text = ACHIEVEMENTS[id].text;
            opts.onAchievement(id);
          }
        }
      }
      st.egg = { text, p: 0, from: sc.lvl >= 2 && time - sc.at > 50 ? 400 : LETTER.egg };
      opts.onTear(was >= 2 ? 'gone' : was === 0 ? 'scar' : 'off');
    } else {
      st.egg = { text: nextEgg(), p: 0, from: EGG_FROM };
      opts.onTear('plain');
    }
    eggAt = time;
  };

  let raf = 0;
  let lastDraw = '';
  const frame = (time: number) => {
    raf = requestAnimationFrame(frame);
    if (window.scrollY > window.innerHeight * 1.2) return; // covered by the next section
    const since = started ? time - t0 : -1;

    /* the stitching */
    if (!started) {
      st.load = opts.getLoad();
      const nd = print.needle(st.load);
      opts.onNeedle(nd.x, nd.y);
    } else if (!opts.still) {
      st.load = 1;
      st.set = clamp01(since / 500);
      st.roles = clamp01((since - 1500) / 1400);
      st.resume = clamp01((since - 2300) / 700);
      // the surprise: the flat silk bursts into its pleats
      depthMul = since < 250 ? 0 : easeBack(clamp01((since - 250) / 1500));
    }
    for (let i = 0; i < ROLES.length; i++) {
      const target = hoverRole === i && st.roles >= 1 ? 1 : 0;
      st.work[i] += (target - st.work[i]) * (target ? 0.07 : 0.12);
      if (Math.abs(target - st.work[i]) < 0.004) st.work[i] = target;
    }
    st.tight += ((hoverResume ? 1 : 0) - st.tight) * 0.15;
    if (Math.abs((hoverResume ? 1 : 0) - st.tight) < 0.004) st.tight = hoverResume ? 1 : 0;
    if (st.egg) {
      const e = time - eggAt;
      // the message only comes once the rip is sewn shut
      const f0 = st.egg.from;
      st.egg.p = e < f0 ? 0 : e < f0 + 800 ? (e - f0) / 800 : e < f0 + 3200 ? 1 : 1 - (e - f0 - 3200) / 600;
      if (e > f0 + 3800) st.egg = null;
    }
    // the thread under your hand: taut while you strain, then the snap and the repair
    if (ptr.down && ptr.grab >= 0 && ptr.strainAt) {
      const at = restToPrint(ptr.gx, ptr.gy);
      st.snap = { x: at.x, y: at.y, t: Math.min(0, time - ptr.strainAt - STRAIN_MS) };
    } else if (st.snap) {
      if (st.snap.t < 0) st.snap = null; // let go in time: the thread relaxes
      else {
        st.snap.t = time - snapAt;
        if (st.snap.t > 4800) st.snap = null;
      }
    }
    const sig = `${st.load.toFixed(3)}|${st.set.toFixed(2)}|${st.roles.toFixed(3)}|${st.resume.toFixed(3)}|${st.tight.toFixed(2)}|${st.work.map((w) => w.toFixed(3)).join(',')}|${st.egg ? st.egg.p.toFixed(3) : ''}|${st.snap ? Math.round(st.snap.t / 16) : ''}|${scarsMoving ? Math.round(time / (opts.lite ? 50 : 16)) : ''}|${scarVer}`;
    if (sig !== lastDraw) {
      lastDraw = sig;
      st.now = time;
      scarsMoving = print.draw(st);
    }

    /* the gather toward a hovered role / the résumé */
    const tgt = hoverRole >= 0 ? print.roleBoxes[hoverRole] : hoverResume ? print.resumeBox : null;
    if (tgt) {
      const [wx, wy] = toWorld(tgt.x + 24, tgt.y + tgt.h / 2);
      pinch.x = wx;
      pinch.y = wy;
    }
    pinch.a += ((tgt ? 1 : 0) - pinch.a) * 0.06;


    /* the cloth */
    flow(opts.still ? 14 : time / 1000 + 14);
    stepCloth(time);
    if (!opts.lite) stepCloth(time + 8);
    if (ptr.down && ptr.grab >= 0) {
      const strain = Math.hypot(pos[ptr.grab * 3] - ptr.gx, pos[ptr.grab * 3 + 1] - ptr.gy);
      if (strain > WORLD_H * (opts.compact ? 0.18 : 0.22)) {
        if (!ptr.strainAt) ptr.strainAt = time;
        else if (time - ptr.strainAt > STRAIN_MS) tear(time);
      } else ptr.strainAt = 0;
    }
    (attr.array as Float32Array).set(pos);
    attr.needsUpdate = true;
    geo.computeVertexNormals();

    /* the light */
    if (!started) {
      // the needle carries a small lime light over the flat, dark silk
      const nd = print.needle(st.load);
      const [wx, wy] = toWorld(nd.x, nd.y);
      lime.position.set(wx, wy, 1.1);
      lime.intensity = st.load > 0 ? 10 : 0;
      lime.distance = 7;
      key.intensity = 0.05;
      ambient.intensity = 0.07;
    } else {
      // the room comes up, and the light follows the cursor slowly; it wanders when idle
      const e = opts.still ? 1 : easeOut(clamp01((since - 200) / 1600));
      const idle = time - ptr.at > 3000;
      const tx = idle ? worldW * 0.42 * Math.sin(time / 5200) : ptr.wx;
      const ty = idle ? WORLD_H * 0.38 * Math.sin(time / 3900 + 1.2) : ptr.wy;
      const kk = e < 1 ? 0.015 : 0.03;
      lime.position.x += (tx - lime.position.x) * kk;
      lime.position.y += (ty - lime.position.y) * kk;
      lime.position.z = 1.1 + 2.1 * e;
      lime.distance = 7 + 19 * e;
      lime.intensity = 10 + 24 * e;
      key.intensity = 0.05 + 1.75 * e;
      ambient.intensity = 0.07 + 0.28 * e;
    }

    // the snap: a soft lime glow blooms and settles, no jolt
    if (flash > 0.001) {
      lime.intensity += 36 * flash;
      renderer.toneMappingExposure = 1.05 + 0.12 * flash;
      flash *= 0.93;
    } else if (renderer.toneMappingExposure !== 1.05) {
      renderer.toneMappingExposure = 1.05;
    }

    if (pieces.length) stepPieces(time);
    if (glows.length) stepGlows(time);
    renderer.render(scene, camera);
    if (st.resume > 0) trackResume();
  };
  raf = requestAnimationFrame(frame);

  return {
    start,
    roleBoxes: print.roleBoxes,
    resumeBox: print.resumeBox,
    hoverRole(i: number) { hoverRole = i; },
    hoverResume(v: boolean) { hoverResume = v; },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      clearTimeout(hold);
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onUp);
      geo.dispose();
      mat.dispose();
      print.tex.dispose();
      print.bump.dispose();
      for (const gl of glows) {
        gl.mesh.geometry.dispose();
        const m = gl.mesh.material as THREE.MeshBasicMaterial;
        m.map?.dispose();
        m.dispose();
      }
      for (const pc of pieces) {
        pc.mesh.geometry.dispose();
        const m = pc.mesh.material as THREE.MeshStandardMaterial;
        m.map?.dispose();
        m.dispose();
      }
      renderer.dispose();
    },
  };
}

type Silk = ReturnType<typeof mountSilk>;

export default function HeroField() {
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const compact = useMediaQuery('(max-width: 767px)');
  // the loader plays on a fresh open or refresh only, not when navigating back to /
  const [instant] = useState(hasHeroVisited);
  // weak GPUs (and phones) get the light silk; a strong one that stutters anyway drops to it, and that's remembered
  const [lite, setLite] = useState(() => deviceTier() !== 'none');
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const needleEl = useRef<HTMLDivElement>(null);
  const resumeBtn = useRef<HTMLButtonElement>(null);
  const silk = useRef<Silk | null>(null);
  const [count, setCount] = useState(still || instant ? 100 : 0);
  const [live, setLive] = useState(instant);
  const [played, setPlayed] = useState(false);
  const [failed, setFailed] = useState(false);
  const [navOn, setNavOn] = useState(false);
  const [boxes, setBoxes] = useState<{ roles: Box[]; resume: Box } | null>(null);
  const [tapped, setTapped] = useState(-1); // touch: the role whose work is sewn in
  const confettiEl = useRef<HTMLCanvasElement>(null);
  // badges: every achievement unlocked this visit, kept until the page is refreshed
  const [badges, setBadges] = useState<AchievementId[]>(() => ORDER.filter((id) => unlocked.has(id)));
  const [fresh, setFresh] = useState<AchievementId | null>(null);
  const unlock = useRef<(id: AchievementId) => void>(() => undefined);
  const [stage, setStage] = useState(discovered);
  const discover = (n: number) => {
    if (n <= discovered) return;
    discovered = n;
    setStage(n);
  };
  const [riddle, setRiddle] = useState<AchievementId | null>(null);
  const isTouchDevice = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
  unlock.current = (id) => {
    setBadges(ORDER.filter((x) => unlocked.has(x)));
    setFresh(id);
    if (!still && confettiEl.current) confetti(confettiEl.current, lite);
  };
  useEffect(() => {
    if (!fresh) return;
    const t = setTimeout(() => setFresh(null), 4200);
    return () => clearTimeout(t);
  }, [fresh]);
  const liveRef = useRef(instant);
  const loadRef = useRef(still || instant ? 1 : 0);

  // this hero is its own loader
  useEffect(() => {
    markSiteReady();
    markHeroVisited();
  }, []);

  // the navbar only appears once you scroll
  useEffect(() => {
    const f = () => setNavOn(window.scrollY > window.innerHeight * 0.35);
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);

  // the silk: built once the fonts are in (they're stitched into it), rebuilt on resize
  useEffect(() => {
    const h = host.current, c = canvas.current;
    if (!h || !c) return;
    let alive = true;
    let counting = 0;
    const build = () => {
      silk.current?.dispose();
      try {
        const s = mountSilk(h, c, {
          compact,
          still,
          instant: instant || liveRef.current,
          lite,
          onPlay: () => { setPlayed(true); discover(1); },
          getLoad: () => loadRef.current,
          onAchievement: (id) => unlock.current(id),
          onTear: (kind) => discover(kind === 'plain' ? 2 : kind === 'scar' ? 3 : 4),
          onResumeBox: (b) => {
            const el = resumeBtn.current;
            if (!el) return;
            el.style.left = `${b.x}px`;
            el.style.top = `${b.y}px`;
            el.style.width = `${b.w}px`;
            el.style.height = `${b.h}px`;
          },
          onNeedle: (x, y) => {
            const el = needleEl.current;
            if (el) el.style.transform = `translate3d(${x + 16}px, ${y - 30}px, 0)`;
          },
        });
        silk.current = s;
        setBoxes({ roles: s.roleBoxes, resume: s.resumeBox });
        if (liveRef.current) s.start();
      } catch {
        setFailed(true);
        liveRef.current = true;
        setLive(true);
      }
    };
    // the count starts once the silk is ready, so the needle has something to sew
    const count = () => {
      if (still) return;
      const t0 = performance.now();
      const f = () => {
        const p = Math.min(1, (performance.now() - t0) / COUNT_MS);
        // the needle hesitates between the two words
        const eased = p < 0.5 ? 0.5 * easeOut(p * 2) : 0.5 + 0.5 * easeOut((p - 0.5) * 2);
        loadRef.current = eased;
        setCount(Math.round(p * 100));
        if (p < 1) counting = requestAnimationFrame(f);
      };
      counting = requestAnimationFrame(f);
    };
    Promise.all([
      document.fonts.load("800 100px 'Inter Tight'"),
      document.fonts.load("900 100px 'Inter Tight'"),
      document.fonts.load("500 30px 'JetBrains Mono'"),
    ])
      .catch(() => undefined)
      .then(() => {
        if (!alive) return;
        build();
        if (!liveRef.current) count();
      });
    let to = 0;
    let size = { w: h.clientWidth, h: h.clientHeight };
    const onResize = () => {
      clearTimeout(to);
      to = window.setTimeout(() => {
        // a phone's address bar sliding in and out changes the height a little: that's not worth rebuilding the silk for
        const w = h.clientWidth, hh = h.clientHeight;
        if (w === size.w && Math.abs(hh - size.h) < size.h * 0.18) return;
        size = { w, h: hh };
        build();
      }, 220);
    };
    window.addEventListener('resize', onResize);
    return () => {
      alive = false;
      clearTimeout(to);
      cancelAnimationFrame(counting);
      window.removeEventListener('resize', onResize);
      silk.current?.dispose();
      silk.current = null;
    };
  }, [compact, still, instant, lite]);

  // watch the full silk for a few seconds once it's live: if it stutters, rebuild it light
  useEffect(() => {
    if (!live || lite || still) return;
    return watchFrames(() => {
      rememberLite();
      setLite(true);
    }, { delay: 2600, ms: 4000 });
  }, [live, lite, still]);

  // at 100, the thread pulls tight and the silk comes alive
  useEffect(() => {
    if (count < 100 || liveRef.current) return;
    const id = setTimeout(() => {
      liveRef.current = true;
      setLive(true);
      silk.current?.start();
    }, still ? 0 : 250);
    return () => clearTimeout(id);
  }, [count, still]);

  const appear = (d: number) => ({
    initial: { opacity: 0 },
    animate: { opacity: live ? 1 : 0 },
    transition: { duration: 1, delay: instant ? 0 : d, ease: EASE },
  });
  const link = 'transition-colors duration-300 hover:text-[#A3E635]';
  const pad = compact ? '18px' : 'clamp(20px, 2.6vw, 44px)';
  const at = (b: Box): React.CSSProperties => ({ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h });

  return (
    <>
    {/* outside the hero's own layer, so it stays above every section once it shows */}
    <div style={{ position: 'relative', zIndex: 70, opacity: navOn ? 1 : 0, pointerEvents: navOn ? 'auto' : 'none', transition: 'opacity .5s' }}>
      <Navbar />
    </div>
    <section
      ref={host}
      id="home"
      style={{ position: 'sticky', top: 0, height: '100svh', minHeight: 540, background: BG, color: TXT, overflow: 'hidden', zIndex: 0, touchAction: 'pan-y', cursor: live ? 'grab' : 'default' }}
    >
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />

      {/* screen readers and the no-WebGL fallback get the name as text */}
      <h1
        style={
          failed
            ? { position: 'absolute', left: pad, top: pad, margin: 0, fontFamily: "'Inter Tight', sans-serif", fontWeight: 800, fontSize: 'clamp(4rem, 12vw, 14rem)', lineHeight: 0.9, textTransform: 'uppercase', letterSpacing: '-0.06em' }
            : { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', margin: 0 }
        }
      >
        Darshil Nathwani
      </h1>

      {/* the loader's counter rides with the needle */}
      {!still && !failed && (
        <motion.div
          aria-hidden
          animate={{ opacity: live || count === 0 ? 0 : 1 }}
          transition={{ duration: 0.4 }}
          style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
        >
          <div ref={needleEl} style={{ fontFamily: MONO, whiteSpace: 'nowrap', willChange: 'transform' }}>
            <div style={{ fontSize: 13, letterSpacing: '0.2em', color: LIME, textShadow: `0 0 14px rgba(163,230,53,0.6)` }}>{String(count).padStart(3, '0')}</div>
            <div style={{ marginTop: 4, fontSize: 9, letterSpacing: '0.26em', textTransform: 'uppercase', color: 'rgba(248,250,252,0.4)' }}>Stitching</div>
          </div>
        </motion.div>
      )}

      {/* hit areas over what's stitched: the roles and the résumé */}
      {boxes && live && !failed && (
        <>
          {boxes.roles.map((b, i) => (
            <div
              key={ROLES[i].n}
              aria-label={`${ROLES[i].label}: ${ROLES[i].work}`}
              title={ROLES[i].work}
              onPointerEnter={(e) => !isTouch(e) && silk.current?.hoverRole(i)}
              onPointerLeave={(e) => !isTouch(e) && silk.current?.hoverRole(-1)}
              onPointerUp={(e) => {
                if (!isTouch(e)) return;
                const next = tapped === i ? -1 : i;
                setTapped(next);
                silk.current?.hoverRole(next);
              }}
              style={{ ...at(b), cursor: 'crosshair', zIndex: 4 }}
            />
          ))}
          <button
            ref={resumeBtn}
            aria-label="Download résumé"
            onClick={downloadResume}
            onMouseEnter={() => silk.current?.hoverResume(true)}
            onMouseLeave={() => silk.current?.hoverResume(false)}
            onFocus={() => silk.current?.hoverResume(true)}
            onBlur={() => silk.current?.hoverResume(false)}
            style={{ ...at(boxes.resume), zIndex: 5, minHeight: 0, background: 'transparent', border: 0, padding: 0, cursor: 'pointer' }}
          />
        </>
      )}
      {failed && (
        <button onClick={downloadResume} className={link} style={{ position: 'absolute', top: pad, right: pad, zIndex: 5, minHeight: 0, background: 'none', border: 0, color: LIME, fontFamily: MONO, fontSize: 13, letterSpacing: '0.16em', textTransform: 'uppercase', cursor: 'pointer' }}>
          Résumé ↓
        </button>
      )}

      {/* hidden achievements: circular badges at the top (kept until refresh), and confetti */}
      <canvas ref={confettiEl} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 6 }} />
      {/* the row (and the ghosts of the rest) only appears once the first achievement is unlocked */}
      {live && !failed && badges.length > 0 && (
        <div data-no-grab style={{ position: 'absolute', left: compact ? pad : '50%', top: compact ? 12 : 20, transform: compact ? 'none' : 'translateX(-50%)', zIndex: 7, display: 'flex', gap: compact ? 10 : 14, alignItems: 'flex-start' }}>
          {ORDER.map((id) => {
            const got = badges.includes(id);
            const label = got ? ACHIEVEMENTS[id].title : ACHIEVEMENTS[id].riddle;
            const show = id === fresh || riddle === id;
            return (
              <motion.div
                key={id + (got ? '-got' : '-ghost')}
                role="img"
                aria-label={got ? `Hidden achievement: ${ACHIEVEMENTS[id].title}` : `Locked achievement. Hint: ${ACHIEVEMENTS[id].riddle}`}
                initial={got ? { scale: 0.3, opacity: 0, rotate: -40 } : { opacity: 0 }}
                animate={got ? { scale: 1, opacity: 1, rotate: 0 } : { opacity: 1 }}
                transition={got ? { type: 'spring', stiffness: 260, damping: 16 } : { duration: 1.2, ease: EASE }}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setRiddle(id)}
                onPointerLeave={(e) => e.pointerType === 'mouse' && setRiddle(null)}
                onClick={() => isTouchDevice && setRiddle(riddle === id ? null : id)}
                style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'default' }}
              >
                <div
                  style={
                    got
                      ? {
                          width: compact ? 38 : 48, height: compact ? 38 : 48, borderRadius: '50%', display: 'grid', placeItems: 'center', position: 'relative',
                          border: `1.5px solid ${LIME}`,
                          background: 'radial-gradient(circle at 35% 30%, #23262a 0%, #0c0d0e 70%)',
                          boxShadow: `0 0 ${id === fresh ? 26 : 12}px rgba(163,230,53,${id === fresh ? 0.55 : 0.28}), inset 0 1px 0 rgba(255,255,255,0.08)`,
                          transition: 'box-shadow .8s',
                        }
                      : {
                          // locked: a faint ghost, dashed like an unfinished stitch
                          width: compact ? 38 : 48, height: compact ? 38 : 48, borderRadius: '50%', display: 'grid', placeItems: 'center', position: 'relative',
                          border: `1.5px dashed rgba(248,250,252,${riddle === id ? 0.45 : 0.22})`,
                          background: 'rgba(10,10,11,0.45)',
                          transition: 'border-color .4s',
                        }
                  }
                >
                  {got && <span style={{ position: 'absolute', inset: compact ? 4 : 5, borderRadius: '50%', border: '1px dashed rgba(163,230,53,0.55)' }} />}
                  <span
                    style={{
                      fontFamily: "'Inter Tight', sans-serif", fontWeight: 900, letterSpacing: '-0.04em',
                      fontSize: got && id === 'both' ? (compact ? 12 : 15) : compact ? 15 : 19,
                      color: got ? LIME : `rgba(248,250,252,${riddle === id ? 0.55 : 0.28})`,
                      textShadow: got ? '0 0 10px rgba(163,230,53,0.6)' : 'none',
                    }}
                  >
                    {got ? ACHIEVEMENTS[id].glyph : '?'}
                  </span>
                </div>
                {/* the title as it's unlocked; the riddle on hover (tap on phones) */}
                <motion.span
                  initial={false}
                  animate={{ opacity: show ? 1 : 0, y: show ? 0 : -4 }}
                  transition={{ duration: 0.4 }}
                  style={{ position: 'absolute', top: '100%', marginTop: 8, fontFamily: MONO, fontSize: compact ? 9 : 10, letterSpacing: got ? '0.18em' : '0.08em', textTransform: got ? 'uppercase' : 'none', fontStyle: got ? 'normal' : 'italic', color: got ? TXT : 'rgba(248,250,252,0.7)', whiteSpace: 'nowrap', pointerEvents: 'none', textShadow: '0 1px 6px #000' }}
                >
                  {label}
                </motion.span>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* the hint: one step ahead of the visitor, sewn in fresh each time they find something */}
      {!failed && live && stage < HINTS.length && !(badges.length === ORDER.length) && (
        <div
          aria-live="polite"
          style={{ position: 'absolute', right: pad, bottom: `calc(${compact ? 16 : 20}px + env(safe-area-inset-bottom, 0px))`, zIndex: 4, pointerEvents: 'none', textAlign: 'right' }}
        >
          <motion.div
            key={stage}
            initial={{ clipPath: 'inset(0 100% 0 0)', opacity: 0.4 }}
            animate={{ clipPath: 'inset(0 0% 0 0)', opacity: 1 }}
            transition={{ duration: 1.1, ease: EASE, delay: stage === 0 && !instant ? 3.6 : 0.9 }}
            style={{ fontFamily: MONO, fontSize: compact ? 9 : 9.5, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(248,250,252,0.42)', whiteSpace: 'nowrap', paddingBottom: 5, backgroundImage: 'linear-gradient(90deg, rgba(163,230,53,0.55) 50%, transparent 50%)', backgroundSize: '8px 1px', backgroundRepeat: 'repeat-x', backgroundPosition: '0 100%' }}
          >
            {stage === 0 && isTouchDevice ? 'Hold the silk a moment.' : HINTS[stage]}
          </motion.div>
        </div>
      )}

      {/* email — bottom left (under NATHWANI on phones) */}
      <motion.div
        {...appear(3)}
        style={{ position: 'absolute', left: pad, bottom: `calc(${compact ? 16 : 20}px + env(safe-area-inset-bottom, 0px))`, zIndex: 4, fontFamily: MONO, fontSize: compact ? 12 : 'clamp(13px, 1vw, 16px)', letterSpacing: '0.02em', color: 'rgba(248,250,252,0.62)', cursor: 'auto' }}
      >
        <a className={link} style={{ minHeight: 0 }} href={`mailto:${EMAIL}`}>
          {EMAIL}
        </a>
      </motion.div>
    </section>
    </>
  );
}
