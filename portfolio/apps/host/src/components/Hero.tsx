import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { profile } from '../content/career';

function useTypedRoles(roles: string[], reduced: boolean): string {
  const [text, setText] = useState(reduced ? roles.join(' · ') : '');
  useEffect(() => {
    if (reduced) return;
    let role = 0;
    let char = 0;
    let deleting = false;
    let timer: number;
    const step = (): void => {
      const word = roles[role];
      char += deleting ? -1 : 1;
      setText(word.slice(0, char));
      let delay = deleting ? 35 : 70;
      if (!deleting && char === word.length) { deleting = true; delay = 1400; }
      else if (deleting && char === 0) { deleting = false; role = (role + 1) % roles.length; delay = 300; }
      timer = window.setTimeout(step, delay);
    };
    timer = window.setTimeout(step, 1800);
    return () => window.clearTimeout(timer);
  }, [roles, reduced]);
  return text;
}

export default function Hero({ reduced }: { reduced: boolean }) {
  const typed = useTypedRoles(profile.roles, reduced);
  return (
    <section className="hero" aria-labelledby="hero-name">
      <h1 id="hero-name" className="sr-only">{profile.name}, frontend engineer</h1>
      <div className="wrap">
        <motion.p
          className="hero-roles"
          aria-live="off"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reduced ? 0 : 1.6, duration: 0.6 }}
        >
          &gt; {typed}<span aria-hidden="true" className="caret">▍</span>
        </motion.p>
        <motion.p
          className="hero-intro"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reduced ? 0 : 2, duration: 0.7 }}
        >
          {profile.intro}
        </motion.p>
        <motion.p
          className="scroll-cue"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0.4, 1] }}
          transition={{ delay: reduced ? 0 : 2.6, duration: 2, repeat: reduced ? 0 : Infinity, repeatType: 'mirror' }}
        >
          SCROLL TO ENTER ↓
        </motion.p>
      </div>
    </section>
  );
}
