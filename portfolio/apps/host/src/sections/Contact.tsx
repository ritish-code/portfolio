import { useEffect, useRef, useState } from 'react';
import { profile } from '../content/career';

const script: { cmd: string; out: string }[] = [
  { cmd: 'whoami', out: 'ritish — frontend engineer, 5 yrs' },
  { cmd: 'cat stack.txt', out: 'react · angular · typescript · rxjs · signals · three' },
  { cmd: 'status --hiring', out: 'open to senior frontend roles ✓' },
];

export default function Contact({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(reduced ? script.length : 0);

  useEffect(() => {
    if (reduced) return;
    const el = ref.current;
    if (!el) return;
    let t = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      t = window.setInterval(() => setShown((n) => {
        if (n + 1 >= script.length) window.clearInterval(t);
        return n + 1;
      }), 700);
    }, { threshold: 0.5 });
    io.observe(el);
    return () => { io.disconnect(); window.clearInterval(t); };
  }, [reduced]);

  return (
    <div className="contact" id="contact">
        <div ref={ref} className="terminal" role="log" aria-label="Terminal">
          <div className="terminal-bar" aria-hidden="true"><span /><span /><span /></div>
          <div className="terminal-body mono">
            {script.slice(0, shown).map((l) => (
              <div key={l.cmd}>
                <div><span className="ok">➜</span> <span className="accent">~</span> {l.cmd}</div>
                <div className="dim">{l.out}</div>
              </div>
            ))}
            <div><span className="ok">➜</span> <span className="accent">~</span> <span className="caret">▍</span></div>
          </div>
        </div>
        <div className="row contact-actions">
          <a className="btn primary" href={`mailto:${profile.email}`}>Email me</a>
          <a className="btn" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
          {profile.resumeUrl && <a className="btn" href={profile.resumeUrl} download>Résumé (PDF)</a>}
        </div>
    </div>
  );
}
