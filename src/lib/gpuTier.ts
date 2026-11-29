// How much 3D this machine can take, shared by the home hero (the silk) and the projects book.

const KEY = 'gpu-lite';

/**
 * 'hard' — software rendering, no WebGL, or an integrated GPU (Intel HD / UHD / Iris, AMD Radeon Graphics / Vega,
 *          phone GPUs), or a machine that stuttered before: the light version, for good.
 * 'soft' — few cores, little memory, a touch screen, or a GPU that won't say what it is: start light; the book may
 *          move up if it proves very smooth.
 * 'none' — a dedicated GPU (or Apple silicon): the full version, dropping back if it stutters.
 * `?lite=1` / `?lite=0` force either way, for testing.
 */
export function deviceTier(): 'hard' | 'soft' | 'none' {
  try {
    const q = new URLSearchParams(location.search).get('lite');
    if (q === '1') return 'hard';
    if (q === '0') return 'none';
    if (localStorage.getItem(KEY) === '1') return 'hard';
    const gl = document.createElement('canvas').getContext('webgl');
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    const r = info ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    if (!gl || /swiftshader|llvmpipe|software|basic render|microsoft basic/i.test(r)) return 'hard';
    const dedicated = /nvidia|geforce|quadro|rtx|gtx|radeon\s*(rx|pro)|arc\(tm\)|apple m\d|apple gpu/i.test(r);
    const integrated = /intel|iris|uhd|radeon\(tm\)\s*graphics|radeon graphics|vega|mali|adreno|powervr/i.test(r);
    if (integrated && !dedicated) return 'hard';
    const n = navigator as Navigator & { deviceMemory?: number };
    if ((n.hardwareConcurrency ?? 8) <= 4 || (n.deviceMemory ?? 8) <= 4 || matchMedia('(pointer: coarse)').matches) return 'soft';
    if (!r) return 'soft';
    return 'none';
  } catch {
    return 'hard';
  }
}

/** This machine stuttered: start light everywhere from now on. */
export function rememberLite() {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* private mode */
  }
}

/**
 * Watch frame times for `ms` (after `delay`), and call `onSlow` if more than `share` of frames take longer than
 * ~22 ms (under about 45 fps). Returns a cancel function.
 */
export function watchFrames(onSlow: () => void, { delay = 1200, ms = 4000, share = 0.08 } = {}) {
  let raf = 0, last = 0, slow = 0, n = 0, t0 = 0;
  const tick = (t: number) => {
    if (!t0) t0 = t;
    if (last && !document.hidden) {
      const dt = t - last;
      if (dt < 250) {
        if (dt > 22) slow++;
        n++;
      }
    }
    last = t;
    if (t - t0 > ms) {
      if (n > 30 && slow / n > share) onSlow();
      return;
    }
    raf = requestAnimationFrame(tick);
  };
  const start = window.setTimeout(() => (raf = requestAnimationFrame(tick)), delay);
  return () => {
    clearTimeout(start);
    cancelAnimationFrame(raf);
  };
}
