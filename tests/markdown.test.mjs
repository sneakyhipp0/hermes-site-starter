import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inline, parseMarkdown, plainText } from '../lib/markdown.mjs';

test('headings, paragraphs and both kinds of list', () => {
  const b = parseMarkdown('Intro line one\nline two\n\n## Steps\n\n1. First\n2. Second\n\n- a\n- b\n\n### Small\nEnd.');
  assert.deepEqual(b.map(x => x.type), ['p', 'h2', 'ol', 'ul', 'h3', 'p']);
  assert.equal(b[0].parts[0].text, 'Intro line one line two');
  assert.deepEqual(b[2].items.map(i => i[0].text), ['First', 'Second']);
});

test('bold, italic and safe links only', () => {
  assert.deepEqual(inline('a **b** *c* [d](/contact) [e](https://x.example/y)'), [
    { t: 'text', text: 'a ' }, { t: 'b', text: 'b' }, { t: 'text', text: ' ' }, { t: 'i', text: 'c' }, { t: 'text', text: ' ' },
    { t: 'a', text: 'd', href: '/contact' }, { t: 'text', text: ' ' }, { t: 'a', text: 'e', href: 'https://x.example/y' }]);
  for (const bad of ['javascript:alert(1)', '//evil.example', 'http://plain.example', 'data:text/html,x'])
    assert.ok(inline(`[x](${bad})`).every(p => p.t === 'text'), bad);
});

test('HTML in a post stays text', () => {
  const b = parseMarkdown('<script>alert(1)</script> <img src=x onerror=y>');
  assert.equal(b.length, 1);
  assert.equal(b[0].parts[0].text, '<script>alert(1)</script> <img src=x onerror=y>');
});

test('Windows line endings and a single # line', () => {
  assert.deepEqual(parseMarkdown('# Title\r\n\r\nText').map(x => x.type), ['p', 'p']);
  assert.equal(plainText('## Hi\n\n- **one**\n- two'), 'Hi one two');
});
