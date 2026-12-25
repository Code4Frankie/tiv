import { useId, useState } from 'react';

// Shortens text to about `limit` characters, cutting at a word and adding an ellipsis.
export function shorten(text, limit = 150) {
  const t = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= limit) return t;
  let cut = t.slice(0, limit);
  const sp = cut.lastIndexOf(' ');
  if (sp > limit * 0.6) cut = cut.slice(0, sp);
  return `${cut.replace(/[\s,;:.\-\u2013]+$/, '')}\u2026`;
}

// Shows the first ~150 characters; a "Read more" button reveals the rest. Paragraphs are separated by a blank line.
export default function ReadMore({ text, limit = 150, className = '', lead = false }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const full = String(text ?? '').trim();
  const flat = full.replace(/\s+/g, ' ');
  const long = flat.length > limit;
  const paras = full.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
  return (
    <div className={`rm${lead ? ' lead' : ''}${className ? ` ${className}` : ''}`}>
      <div id={id}>
        {!long || open ? paras.map((p, i) => <p key={i}>{p}</p>) : <p>{shorten(flat, limit)}</p>}
      </div>
      {long && (
        <button type="button" className="more-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
          {open ? 'Read less' : 'Read more'}
        </button>
      )}
    </div>
  );
}
