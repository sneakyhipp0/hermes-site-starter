// A small, safe Markdown reader for blog posts in content/site.json. It returns plain data that
// components/Markdown.tsx turns into React elements, so no HTML from a post ever reaches the page.
// Supported: ## and ### headings, paragraphs, "- " lists, "1. " lists, **bold**, *italic* and
// [links](/path or https://...). Anything else shows as plain text.

const SAFE_HREF = /^(\/(?!\/)[^\s]*|https:\/\/[^\s]+|mailto:[^\s]+|tel:\+?[\d-]+)$/;

/** Inline text -> [{ t: 'text' | 'b' | 'i' | 'a', text, href? }]. */
export function inline(src) {
  const out = [];
  const re = /\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (let m; (m = re.exec(src));) {
    if (m.index > last) out.push({ t: 'text', text: src.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ t: 'b', text: m[1] });
    else if (m[2] !== undefined) out.push({ t: 'i', text: m[2] });
    else if (SAFE_HREF.test(m[4])) out.push({ t: 'a', text: m[3], href: m[4] });
    else out.push({ t: 'text', text: m[3] });
    last = re.lastIndex;
  }
  if (last < src.length) out.push({ t: 'text', text: src.slice(last) });
  return out;
}

/** Markdown -> [{ type: 'h2' | 'h3' | 'p' | 'ul' | 'ol', parts? , items? }]. */
export function parseMarkdown(md) {
  const blocks = [];
  const lines = String(md ?? '').replace(/\r\n?/g, '\n').split('\n');
  let para = [];
  let list = null;
  const flush = () => {
    if (para.length) blocks.push({ type: 'p', parts: inline(para.join(' ')) });
    para = [];
    if (list) blocks.push(list);
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trim();
    let m;
    if (!line) { flush(); continue; }
    if ((m = /^(#{2,3})\s+(.+)$/.exec(line))) { flush(); blocks.push({ type: m[1].length === 2 ? 'h2' : 'h3', parts: inline(m[2]) }); continue; }
    if ((m = /^[-*]\s+(.+)$/.exec(line)) || (m = /^\d+[.)]\s+(.+)$/.exec(line))) {
      const type = /^\d/.test(line) ? 'ol' : 'ul';
      if (para.length) { blocks.push({ type: 'p', parts: inline(para.join(' ')) }); para = []; }
      if (!list || list.type !== type) { if (list) blocks.push(list); list = { type, items: [] }; }
      list.items.push(inline(m[1]));
      continue;
    }
    if (list) { blocks.push(list); list = null; }
    para.push(line.replace(/^#\s+/, ''));
  }
  flush();
  return blocks;
}

/** Plain words of a post (for its description fallback and reading time). */
export function plainText(md) {
  return parseMarkdown(md).flatMap(b => (b.parts ? [b.parts] : b.items ?? [])).map(parts => parts.map(p => p.text).join('')).join(' ');
}
