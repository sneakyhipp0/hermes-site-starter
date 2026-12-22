import Link from 'next/link';
import { parseMarkdown, type Inline } from '@/lib/markdown.mjs';

// Renders a blog post's Markdown (lib/markdown.mjs) as React elements: no raw HTML.
function Parts({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((p, i) =>
        p.t === 'b' ? <strong key={i}>{p.text}</strong>
          : p.t === 'i' ? <em key={i}>{p.text}</em>
            : p.t === 'a' && p.href ? (p.href.startsWith('/')
              ? <Link key={i} href={p.href} className="font-semibold text-brand underline">{p.text}</Link>
              : <a key={i} href={p.href} className="font-semibold text-brand underline" rel="noopener noreferrer">{p.text}</a>)
              : <span key={i}>{p.text}</span>)}
    </>
  );
}

export default function Markdown({ source }: { source: string }) {
  return (
    <div className="grid gap-4 text-[17px] leading-relaxed text-ink/85">
      {parseMarkdown(source).map((b, i) => {
        if (b.type === 'h2') return <h2 key={i} className="mt-4 text-2xl font-extrabold text-dark"><Parts parts={b.parts} /></h2>;
        if (b.type === 'h3') return <h3 key={i} className="mt-2 text-xl font-bold text-dark"><Parts parts={b.parts} /></h3>;
        if (b.type === 'p') return <p key={i}><Parts parts={b.parts} /></p>;
        const List = b.type === 'ol' ? 'ol' : 'ul';
        return (
          <List key={i} className={`grid gap-1.5 pl-6 ${b.type === 'ol' ? 'list-decimal' : 'list-disc'}`}>
            {b.items.map((parts, j) => <li key={j}><Parts parts={parts} /></li>)}
          </List>
        );
      })}
    </div>
  );
}
