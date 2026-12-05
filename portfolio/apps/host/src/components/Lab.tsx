import type { ReactNode } from 'react';

interface Props {
  id: string;
  /** Accessible name; the visible title and description live in the window chrome (see os/apps.ts). */
  title: string;
  children: ReactNode;
}

export default function Lab({ id, title, children }: Props) {
  return (
    <article className="lab" id={`lab-${id}`} data-lab={id} aria-label={title}>
      {children}
    </article>
  );
}
