import type { ReactNode } from 'react';

interface Props {
  id: string;
  title: string;
  tag: string;
  desc: string;
  children: ReactNode;
}

export default function Lab({ id, title, tag, desc, children }: Props) {
  return (
    <article className="lab" id={`lab-${id}`} data-lab={id} aria-labelledby={`lab-${id}-title`}>
      <div className="lab-head">
        <h3 className="lab-title" id={`lab-${id}-title`}>{title}</h3>
        <span className="lab-tag">{tag}</span>
      </div>
      <p className="lab-desc">{desc}</p>
      {children}
    </article>
  );
}
