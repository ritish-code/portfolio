import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Shared scroll progress (0..1) readable from render loops without React re-renders. */
export const scrollState = { progress: 0, velocity: 0 };

export function useSmoothScroll(enabled: boolean): void {
  useEffect(() => {
    const updateProgress = (): void => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollState.progress = max > 0 ? window.scrollY / max : 0;
    };

    if (!enabled) {
      window.addEventListener('scroll', updateProgress, { passive: true });
      updateProgress();
      return () => window.removeEventListener('scroll', updateProgress);
    }

    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', (l: Lenis) => {
      scrollState.velocity = l.velocity;
      updateProgress();
      ScrollTrigger.update();
    });
    const tick = (time: number): void => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [enabled]);
}
