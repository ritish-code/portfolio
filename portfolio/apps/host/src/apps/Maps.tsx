import Globe from '../scenes/Globe';
import type { AppProps } from '../os/apps';

const stats = [
  { v: '1M+', l: 'users' },
  { v: '14', l: 'countries' },
  { v: '8', l: 'Angular versions' },
];

export default function Maps({ reduced }: AppProps) {
  return (
    <div className="maps" id="lab-globe">
      <Globe reduced={reduced} />
      <dl className="maps-stats">
        {stats.map((s) => (
          <div key={s.l}><dt>{s.l}</dt><dd>{s.v}</dd></div>
        ))}
      </dl>
    </div>
  );
}
