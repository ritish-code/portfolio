// Pure pixel functions shared by the main thread and the Web Worker,
// so the race compares *where* the code runs, not *what* it runs.

export function generateImage(w: number, h: number): Uint8ClampedArray {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const nx = x / w;
      const ny = y / h;
      const wave = Math.sin(nx * 18 + Math.cos(ny * 9) * 3) * 0.5 + 0.5;
      const ring = Math.sin(Math.hypot(nx - 0.6, ny - 0.4) * 40) * 0.5 + 0.5;
      const noise = Math.random() * 60;
      px[i] = 40 + wave * 120 + noise;
      px[i + 1] = 60 + ring * 150 + noise;
      px[i + 2] = 120 + (1 - wave) * 120 + noise;
      px[i + 3] = 255;
    }
  }
  return px;
}

/** Deliberately heavy: naive (non-separable) box blur passes + colour quantisation,
 *  the kind of work a "compress before upload" step does. */
export function heavyProcess(src: Uint8ClampedArray, w: number, h: number, passes: number, radius: number): Uint8ClampedArray {
  let a = new Uint8ClampedArray(src);
  let b = new Uint8ClampedArray(src.length);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let r = 0, g = 0, bl = 0, n = 0;
        for (let dy = -radius; dy <= radius; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= h) continue;
          for (let dx = -radius; dx <= radius; dx++) {
            const xx = x + dx;
            if (xx < 0 || xx >= w) continue;
            const j = (yy * w + xx) * 4;
            r += a[j]; g += a[j + 1]; bl += a[j + 2]; n++;
          }
        }
        const i = (y * w + x) * 4;
        b[i] = r / n; b[i + 1] = g / n; b[i + 2] = bl / n; b[i + 3] = 255;
      }
    }
    [a, b] = [b, a];
  }
  const levels = 6;
  const step = 255 / (levels - 1);
  for (let i = 0; i < a.length; i += 4) {
    a[i] = Math.round(a[i] / step) * step;
    a[i + 1] = Math.round(a[i + 1] / step) * step;
    a[i + 2] = Math.round(a[i + 2] / step) * step;
  }
  return a;
}
