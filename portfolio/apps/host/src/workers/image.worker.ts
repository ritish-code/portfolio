import { heavyProcess } from './imageWork';

interface Job { buffer: ArrayBuffer; w: number; h: number; passes: number; radius: number }

self.onmessage = (e: MessageEvent<Job>) => {
  const { buffer, w, h, passes, radius } = e.data;
  const out = heavyProcess(new Uint8ClampedArray(buffer), w, h, passes, radius);
  (self as unknown as Worker).postMessage({ buffer: out.buffer }, [out.buffer]);
};
