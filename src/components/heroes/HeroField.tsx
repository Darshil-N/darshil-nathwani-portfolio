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
 * Egg:    pull too hard for too long and the silk tears out of your hand,
 *         snaps back, and a message gets stitched into it (a new one each time).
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
const COUNT_MS = 4500;

const ROLES: { n: string; label: string; work: string; x: number; y: number; mx: number; my: number }[] = [
  // x, y: where the role is sewn (fraction of the screen); mx, my: phones
  { n: '01', label: 'AI Engineer', work: 'Drishti-AI · Disha AI · Pravaah AI · Kara-AI', x: 0.6, y: 0.2, mx: 0.4, my: 0.28 },
  { n: '02', label: 'Researcher', work: 'IEEE TENCON 2026 · Drishti-AI, published', x: 0.74, y: 0.36, mx: 0.06, my: 0.36 },
  { n: '03', label: 'Full-stack Developer', work: 'Indian Chess Academy · Velvet Academy · Retro Portfolio', x: 0.06, y: 0.36, mx: 0.3, my: 0.45 },
  { n: '04', label: 'Mobile App Developer', work: 'Crickraft AMS · StrengthKraft · Raahi', x: 0.56, y: 0.57, mx: 0.06, my: 0.54 },
  { n: '05', label: 'Software Engineer', work: 'Saarthi · NETRA · Siddhi AI', x: 0.16, y: 0.6, mx: 0.36, my: 0.63 },
  { n: '06', label: 'Freelance Developer', work: 'Velvet Academy · client sites, shipped solo', x: 0.06, y: 0.74, mx: 0.06, my: 0.72 },
];
const EGGS = ['Easy. It’s silk.', 'Careful, that’s hand-stitched.', 'Okay, you’re strong.', 'Still pulling? The work is below ↓'];

const OVER = 1.1; // the sheet is a little larger than the screen, so its pinned edges sit off-screen
const WORLD_H = 10;
const FOV = 30;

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
  egg: { text: string; p: number } | null;
};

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

    // the easter egg: a message stitched across the middle
    if (st.egg && st.egg.p > 0) {
      const ef = (compact ? 22 : Math.min(54, W * 0.034)) * s;
      g.font = `800 ${ef}px 'Inter Tight', sans-serif`;
      g.letterSpacing = `${-0.02 * ef}px`;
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
  const resumeBox: Box = { x: toScreenX(resumeAt.x - wR) - 12, y: toScreenY(resumeAt.y - ff * 1.05) - 10, w: wR / s + 24, h: (ff * 1.6) / s + 20 };

  return { tex, draw, needle, roleBoxes, resumeBox, X, Y };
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
    ? new THREE.MeshStandardMaterial({ map: print.tex, roughness: 0.38, metalness: 0.12, side: THREE.DoubleSide })
    : new THREE.MeshPhysicalMaterial({
    map: print.tex,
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

  /* input */
  const ptr = { wx: 0, wy: 0, on: false, at: -1e9, down: false, grab: -1, gx: 0, gy: 0, strainAt: 0 };
  const setPtr = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    [ptr.wx, ptr.wy] = toWorld(e.clientX - r.left, e.clientY - r.top);
    ptr.on = window.scrollY < window.innerHeight * 0.3;
    ptr.at = performance.now();
  };
  const onMove = (e: PointerEvent) => setPtr(e);
  const onDown = (e: PointerEvent) => {
    if (!started || e.pointerType === 'touch' || e.button !== 0 || (e.target as HTMLElement).closest('a,button')) return;
    setPtr(e);
    if (!ptr.on) return;
    ptr.down = true;
    ptr.grab = nearest(ptr.wx, ptr.wy);
    ptr.gx = rest[ptr.grab * 3];
    ptr.gy = rest[ptr.grab * 3 + 1];
    ptr.strainAt = 0;
    opts.onPlay();
  };
  const onUp = () => { ptr.down = false; ptr.grab = -1; };
  window.addEventListener('pointermove', onMove, { passive: true });
  host.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('blur', onUp);

  /* what is stitched, and what it's heading toward */
  const done = opts.still || opts.instant;
  const st: PrintState = { load: done ? 1 : 0, set: done ? 1 : 0, roles: done ? 1 : 0, work: ROLES.map(() => 0), resume: done ? 1 : 0, tight: 0, egg: null };
  let hoverRole = -1;
  let hoverResume = false;
  let eggN = 0;
  let eggAt = -1e9;
  let started = done;
  let t0 = done ? -1e9 : 0;
  let depthMul = done ? 1 : 0;
  print.draw(st);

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

  // pulled too far for too long: the silk tears out of your hand and snaps back
  let shake = 0;
  let flash = 0;
  const tear = (time: number) => {
    const j = ptr.grab * 3;
    const cx = pos[j], cy = pos[j + 1];
    ptr.down = false;
    ptr.grab = -1;
    // it rips loose: a hard snap back through the whole sheet, flung outward from where it tore
    for (let i = 0; i < n; i++) {
      if (k[i] > 0.1) continue;
      const dx = pos[i * 3] - cx, dy = pos[i * 3 + 1] - cy;
      const d = Math.hypot(dx, dy) || 1e-3;
      const f = Math.exp(-(d * d) / 22);
      const ring = Math.sin(d * 1.6) * Math.exp(-d / 9);
      prev[i * 3] = pos[i * 3] - (dx / d) * 0.22 * f;
      prev[i * 3 + 1] = pos[i * 3 + 1] - (dy / d) * 0.22 * f;
      prev[i * 3 + 2] = pos[i * 3 + 2] + 1.15 * f + 0.35 * ring + (Math.random() - 0.5) * 0.12;
    }
    shake = 1;
    flash = 1;
    st.egg = { text: EGGS[eggN % EGGS.length], p: 0 };
    eggN++;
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
      st.egg.p = e < 300 ? 0 : e < 1000 ? (e - 300) / 700 : e < 3400 ? 1 : 1 - (e - 3400) / 600;
      if (e > 4000) st.egg = null;
    }
    const sig = `${st.load.toFixed(3)}|${st.set.toFixed(2)}|${st.roles.toFixed(3)}|${st.resume.toFixed(3)}|${st.tight.toFixed(2)}|${st.work.map((w) => w.toFixed(3)).join(',')}|${st.egg ? st.egg.p.toFixed(3) : ''}`;
    if (sig !== lastDraw) {
      lastDraw = sig;
      print.draw(st);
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
      if (strain > WORLD_H * 0.32) {
        if (!ptr.strainAt) ptr.strainAt = time;
        else if (time - ptr.strainAt > 450) tear(time);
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

    // the tear: the room flashes lime and jolts
    if (shake > 0.001 || flash > 0.001) {
      camera.position.x = (Math.random() - 0.5) * 0.35 * shake;
      camera.position.y = (Math.random() - 0.5) * 0.35 * shake;
      camera.rotation.z = (Math.random() - 0.5) * 0.012 * shake;
      lime.intensity += 140 * flash;
      lime.distance = Math.max(lime.distance, 40 * flash);
      key.intensity += 1.2 * flash;
      renderer.toneMappingExposure = 1.05 + 0.6 * flash;
      shake *= 0.9;
      flash *= 0.86;
    } else if (camera.position.x !== 0) {
      camera.position.x = camera.position.y = camera.rotation.z = 0;
      renderer.toneMappingExposure = 1.05;
    }

    renderer.render(scene, camera);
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
      host.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('blur', onUp);
      geo.dispose();
      mat.dispose();
      print.tex.dispose();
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
  const silk = useRef<Silk | null>(null);
  const [count, setCount] = useState(still || instant ? 100 : 0);
  const [live, setLive] = useState(instant);
  const [played, setPlayed] = useState(false);
  const [failed, setFailed] = useState(false);
  const [navOn, setNavOn] = useState(false);
  const [boxes, setBoxes] = useState<{ roles: Box[]; resume: Box } | null>(null);
  const [tapped, setTapped] = useState(-1); // touch: the role whose work is sewn in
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
          onPlay: () => setPlayed(true),
          getLoad: () => loadRef.current,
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
              onPointerEnter={(e) => e.pointerType === 'mouse' && silk.current?.hoverRole(i)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && silk.current?.hoverRole(-1)}
              onPointerUp={(e) => {
                if (e.pointerType === 'mouse') return;
                const next = tapped === i ? -1 : i;
                setTapped(next);
                silk.current?.hoverRole(next);
              }}
              style={{ ...at(b), cursor: 'crosshair', zIndex: 4 }}
            />
          ))}
          <button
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

      {/* the hint, until the first pull */}
      {!compact && !failed && (
        <motion.div
          aria-hidden
          animate={{ opacity: live && !played ? 1 : 0 }}
          transition={{ duration: 0.8, delay: live && !played ? 3.6 : 0 }}
          style={{ position: 'absolute', right: pad, bottom: `calc(${pad} + 4px)`, fontFamily: MONO, fontSize: 9.5, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(248,250,252,0.35)', pointerEvents: 'none' }}
        >
          Grab the silk
        </motion.div>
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
