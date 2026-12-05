interface Props {
  steps: string[];
  /** index of the step the visitor should do next; >= steps.length means done */
  current: number;
  /** short state word, e.g. "auto demo", "your turn", "✓ synced" */
  status?: string;
  onReplay?: () => void;
  /** accessible label for the replay button */
  replayLabel?: string;
}

/** One-line "do this next" pill: only the current step is shown, so labs stay mostly demo, not text. */
export default function StepGuide({ steps, current, status, onReplay, replayLabel = 'Replay demo' }: Props) {
  const done = current >= steps.length;
  return (
    <div className={`hint ${done ? 'done' : ''}`}>
      <span className="hint-num" aria-hidden="true">{done ? '✓' : current + 1}</span>
      <span className="hint-text" aria-current="step">{done ? 'Done. Try it again yourself' : steps[current]}</span>
      {status && <span className="guide-status" role="status" aria-live="polite">{status}</span>}
      {onReplay && (
        <button className="hint-replay" onClick={onReplay} aria-label={replayLabel} title={replayLabel}>▶</button>
      )}
    </div>
  );
}
