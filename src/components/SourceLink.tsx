import sources from '../data/sources.json';

export interface Source {
  id: string;
  title: string;
  url: string;
  publisher: string;
  use: string;
}

export const SOURCES = sources as Source[];

export function sourceById(id: string): Source | undefined {
  return SOURCES.find((s) => s.id === id);
}

/** Inline citation beside the claim it supports. Opens in a new tab safely. */
export function SourceLink({ id, label, className }: { id: string; label?: string; className?: string }) {
  const s = sourceById(id);
  if (!s) return null;
  return (
    <a className={`source-link ${className ?? ''}`} href={s.url} target="_blank" rel="noopener noreferrer" title={`${s.title} — ${s.publisher}`}>
      {label ?? `Source: ${s.publisher === 'JE Dunn Construction' ? 'JE Dunn — ' + s.title.replace(/^JE Dunn — /, '') : s.title}`}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}
