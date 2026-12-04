import { motion } from 'framer-motion';

interface Props {
  steps: string[];
  /** index of the step the visitor should do next; steps before it render as done */
  current: number;
  /** label of the guided demo state, e.g. "Auto demo running" */
  status?: string;
  onReplay?: () => void;
  replayLabel?: string;
}

/** Numbered "how to use this" strip shown above every interactive lab. */
export default function StepGuide({ steps, current, status, onReplay, replayLabel = '▶ Watch demo' }: Props) {
  return (
    <div className="guide">
      <ol className="guide-steps">
        {steps.map((s, i) => {
          const state = i < current ? 'done' : i === current ? 'now' : 'todo';
          return (
            <li key={s} className={`guide-step ${state}`} aria-current={state === 'now' ? 'step' : undefined}>
              <span className="guide-num" aria-hidden="true">
                {state === 'done' ? '✓' : i + 1}
                {state === 'now' && <motion.span className="guide-ping" animate={{ scale: [1, 1.9], opacity: [0.6, 0] }} transition={{ duration: 1.4, repeat: Infinity }} />}
              </span>
              <span>{s}</span>
            </li>
          );
        })}
      </ol>
      <div className="guide-meta">
        {status && <span className="guide-status mono" role="status" aria-live="polite">{status}</span>}
        {onReplay && <button className="btn ghost" onClick={onReplay}>{replayLabel}</button>}
      </div>
    </div>
  );
}
