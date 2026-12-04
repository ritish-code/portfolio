import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { labNames, skills, type Skill } from '../content/career';
import { useInViewOnce } from '../hooks/useInView';

const groupRadius: Record<Skill['group'], number> = { core: 22, state: 33, perf: 42, platform: 47 };
const groupHue: Record<Skill['group'], string> = { core: 'var(--accent)', state: 'var(--accent-2)', perf: 'var(--warn)', platform: 'var(--ok)' };

export default function Skills({ reduced }: { reduced: boolean }) {
  const [active, setActive] = useState<string | null>(null);
  const [touring, setTouring] = useState(!reduced);
  const [ref, inView] = useInViewOnce<HTMLDivElement>(0.4);

  // Self-guided tour: light up one skill after another until the visitor takes over.
  useEffect(() => {
    if (!touring || !inView) return;
    let k = 0;
    setActive(skills[0].name);
    const t = window.setInterval(() => { k = (k + 1) % skills.length; setActive(skills[k].name); }, 2000);
    return () => window.clearInterval(t);
  }, [touring, inView]);

  const choose = (name: string): void => { setTouring(false); setActive(name); };

  const nodes = useMemo(() => skills.map((s, i) => {
    const angle = (i / skills.length) * Math.PI * 2 - Math.PI / 2;
    const r = groupRadius[s.group];
    return { ...s, x: 50 + Math.cos(angle) * r, y: 50 + Math.sin(angle) * r * 0.82 };
  }), []);

  const current = nodes.find((n) => n.name === active);

  const jump = (lab: string): void => {
    document.getElementById(`lab-${lab}`)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  };

  return (
    <section className="chapter" id="skills" aria-labelledby="skills-title">
      <div className="wrap">
        <header className="chapter-head">
          <span className="chapter-period">Constellation</span>
          <h2 className="chapter-title" id="skills-title">Skills, with receipts</h2>
          <p className="chapter-tagline">Every skill links to the demo on this page that proves it.</p>
        </header>

        <p className="mono dim tour-hint" role="status">
          {touring ? '▶ Touring the skills · hover or tap any star to explore yourself' : 'Tap a proof below to jump to that demo'}
        </p>
        <div ref={ref} className="constellation">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="constellation-lines" aria-hidden="true">
            {nodes.map((n) => (
              <line key={n.name} x1="50" y1="50" x2={n.x} y2={n.y}
                className={active === n.name ? 'on' : ''} vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          <div className="constellation-core mono" aria-hidden="true">RS</div>
          {nodes.map((n, i) => (
            <motion.button
              key={n.name}
              className={`star ${active === n.name ? 'on' : ''}`}
              style={{ left: `${n.x}%`, top: `${n.y}%`, ['--c' as string]: groupHue[n.group] }}
              onMouseEnter={() => choose(n.name)}
              onFocus={() => choose(n.name)}
              onClick={() => choose(n.name)}
              aria-pressed={active === n.name}
              animate={reduced ? undefined : { y: [0, -6, 0] }}
              transition={{ duration: 3 + (i % 4), repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 }}
            >
              {n.name}
            </motion.button>
          ))}
        </div>

        <div className="receipts" role="status" aria-live="polite">
          {current ? (
            <>
              <span className="mono dim">{current.name} is proven in →</span>
              {current.provenBy.map((l) => (
                <button key={l} className="pill on" onClick={() => jump(l)}>{labNames[l]}</button>
              ))}
            </>
          ) : <span className="mono dim">Pick a star.</span>}
        </div>
      </div>
    </section>
  );
}
