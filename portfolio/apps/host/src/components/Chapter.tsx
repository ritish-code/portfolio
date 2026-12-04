import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Chapter as ChapterData } from '../content/career';

gsap.registerPlugin(ScrollTrigger);

interface Props {
  data: ChapterData;
  reduced: boolean;
  children?: ReactNode;
  visual?: ReactNode;
}

export default function Chapter({ data, reduced, children, visual }: Props) {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el || reduced) return;
    const ctx = gsap.context(() => {
      // Title: letters rise in
      gsap.from('.chapter-title .ch', {
        yPercent: 110,
        opacity: 0,
        stagger: 0.025,
        duration: 0.9,
        ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 75%' },
      });
      gsap.from('.chapter-head > :not(.chapter-title), .chips li', {
        y: 24,
        opacity: 0,
        stagger: 0.06,
        duration: 0.7,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 70%' },
      });
      // Stats count up
      el.querySelectorAll<HTMLElement>('[data-count]').forEach((node) => {
        const end = Number(node.dataset.count);
        const decimals = end % 1 === 0 ? 0 : 1;
        const obj = { v: 0 };
        gsap.to(obj, {
          v: end,
          duration: 1.6,
          ease: 'power2.out',
          scrollTrigger: { trigger: node, start: 'top 85%' },
          onUpdate: () => { node.textContent = obj.v.toFixed(decimals); },
        });
      });
      gsap.from('.lab', {
        y: 60,
        opacity: 0,
        rotateX: 8,
        stagger: 0.12,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: { trigger: el.querySelector('.labs') ?? el, start: 'top 80%' },
      });
    }, el);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <section ref={root} className="chapter" id={data.id} aria-labelledby={`${data.id}-title`}>
      <div className="wrap">
        <header className="chapter-head">
          <span className="chapter-period">{data.period} · {data.place}</span>
          <h2 className="chapter-title" id={`${data.id}-title`} aria-label={data.company}>
            {data.company.split('').map((c, i) => (
              <span key={i} className="ch" aria-hidden="true">{c === ' ' ? ' ' : c}</span>
            ))}
          </h2>
          <span className="chapter-role">{data.role}</span>
          <p className="chapter-tagline">{data.tagline}</p>
        </header>

        {visual}

        <div className="stats">
          {data.stats.map((s) => (
            <div key={s.label}>
              <div className="stat-value">
                <span data-count={s.value}>{reduced ? s.value : 0}</span>{s.suffix}
              </div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        <ul className="chips" aria-label="Highlights">
          {data.highlights.map((h) => <li key={h}>{h}</li>)}
        </ul>

        {children}
      </div>
    </section>
  );
}
