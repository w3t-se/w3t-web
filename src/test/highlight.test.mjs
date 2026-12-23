import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { compileString } from 'squint-cljs';

// Compile the ClojureScript as the site's build does, and import the result.
const source = fs.readFileSync(new URL('../main/highlight.cljs', import.meta.url), 'utf8');
const core = import.meta.resolve('squint-cljs/core.js');
const js = compileString(source).replace(/(['"])squint-cljs\/core\.js\1/, JSON.stringify(core));
const { highlight } = await import(`data:text/javascript,${encodeURIComponent(js)}`);

const has = (html, cls, text) => assert.ok(html.includes(`<span class="hl-${cls}">${text}</span>`), `${cls} ${text} in\n${html}`);
const plain = (html) => html.replace(/<\/?span[^>]*>/g, '')
  .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&amp;', '&');

test('yaml', () => {
  const html = highlight('a.b/c: "true" # why\nitems:\n  - { name: web, port: 80 }\nurl: http://x:80/#top\non: true', 'yaml');
  has(html, 'key', 'a.b/c');
  has(html, 'str', '&quot;true&quot;');
  has(html, 'com', '# why');
  has(html, 'key', 'port');
  has(html, 'num', '80');
  has(html, 'str', 'http://x:80/#top');
  has(html, 'num', 'true');
});

test('bash', () => {
  const html = highlight('# go\nhelm upgrade --install a \\\n  b=<token> "$X" | grep in-it && cd x#y\nif true; then echo $HOME; fi', 'sh');
  has(html, 'com', '# go');
  for (const c of ['helm', 'grep', 'cd']) has(html, 'fn', c);
  has(html, 'num', '--install');
  has(html, 'key', '&lt;token&gt;');
  has(html, 'key', '$HOME');
  for (const k of ['if', 'then', 'fi']) has(html, 'kw', k);
  assert.ok(html.includes(' x#y'));
});

test('clojure and squint', () => {
  const html = highlight('(defc Main [this {:main/keys [id]}] ; 1\n  #jsx [:p {} "a ; \\"b\\"" #(inc 1) \\( nil])\n(default x)', 'squint');
  has(html, 'kw', 'defc');
  has(html, 'key', ':main/keys');
  has(html, 'com', '; 1');
  has(html, 'kw', '#jsx');
  has(html, 'str', '&quot;a ; \\&quot;b\\&quot;&quot;');
  has(html, 'fn', 'inc');
  has(html, 'num', '\\(');
  has(html, 'num', 'nil');
  has(html, 'fn', 'default');
});

test('an unknown language is escaped and left alone', () => {
  for (const lang of ['', undefined, 'constructor', 'rust']) assert.equal(highlight('<b> & "x"', lang), '&lt;b&gt; &amp; &quot;x&quot;');
});

test('highlighting never changes the code of a post', () => {
  const dir = new URL('../../resources/public/blogs/', import.meta.url);
  let blocks = 0;
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.md'))) {
    for (const [, lang, code] of fs.readFileSync(new URL(f, dir), 'utf8').matchAll(/^``` *(\w*)\n([^]*?)^```/gm)) {
      const html = highlight(code, lang);
      assert.equal(plain(html), code, f);
      assert.match(html, /class="hl-/, `${f}: ${lang} is not highlighted`);
      blocks++;
    }
  }
  assert.ok(blocks > 0);
});
