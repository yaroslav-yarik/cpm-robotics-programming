import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { marked, Renderer } from 'marked';
import hljs from 'highlight.js/lib/core';
import cpp from 'highlight.js/lib/languages/cpp';
import python from 'highlight.js/lib/languages/python';

hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('python', python);

const renderer = new Renderer();
renderer.code = function (block) {
  const language = block.lang;
  if (language !== 'cpp' && language !== 'python') {
    return Renderer.prototype.code.call(this, block);
  }
  const highlighted = hljs.highlight(block.text, { language }).value;
  return '<pre><code class="language-' + language + '">' + highlighted + '</code></pre>\n';
};

const root = fileURLToPath(new URL('../../', import.meta.url));
const source = join(root, 'notes/cpp-algorithms');
const output = join(root, 'docs');
const marker = '<!-- interactive -->';
const escape = s => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function write(name, html) {
  const path = join(output, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, html);
}

const sections = [
  ['hardware', 'Устройство компьютера'], ['cpp', 'Язык C++'],
  ['algorithms', 'Базовые алгоритмы'], ['robotics', 'Прикладные алгоритмы']
];
const navigation = [
  sections[0], sections[1], ['geometry', 'Геометрия'],
  sections[2], ['binary-search', 'Бинпоиск'], sections[3]
];
const legacy = {
  'cpu.html': 'hardware/cpu.html', 'bits.html': 'cpp/bits-and-bitset.html',
  'memory.html': 'cpp/memory-layout.html', 'search.html': 'algorithms/binary-search.html'
};

function build(relative, group) {
  const markdown = readFileSync(join(source, relative), 'utf8').replaceAll('\r\n', '\n')
    .replace(/^\[Читать на сайте с интерактивами\]\([^\n]+\)\.\n\n/m, '')
    .replace(/^\[(Оглавление|Справочник)\]\(\.\.\/README\.md\) [·›] [^\n]+\n\n/m, '');
  const title = /^# (.+)$/m.exec(markdown)[1];
  let body = marked.parse(markdown, { gfm: true, renderer }).replace(/href="([^":#?]+)\.md(#[^"]*)?"/g,
    (_, path, anchor = '') => 'href="' + path.replace(/(^|\/)README$/, '$1index') + '.html' + anchor + '"');
  // Keep the overview visible and let readers enlarge dense labels without leaving the chapter.
  body = body.replace(/<p>(<img [^>]+>)<\/p>/g, (_, image) =>
    '<details class="chapter-diagram"><summary>' + image +
    '<span class="enlarge">Увеличить схему</span><span class="collapse">Свернуть схему</span></summary>' +
    '<div class="diagram-scroll" tabindex="0" role="region" aria-label="Увеличенная схема с прокруткой">' +
    image + '</div></details>');
  if (group) {
    // Index only chapter headings. The embedded experiment has its own controls.
    const sections = [];
    body = body.replace(/<h2>(.*?)<\/h2>/g, (_, heading) => {
      const id = 'part-' + (sections.length + 1);
      const label = heading.replace(/<[^>]+>/g, '');
      sections.push('<li><a href="#' + id + '">' + label + '</a></li>');
      return '<h2 id="' + id + '">' + heading + '</h2>';
    });
    if (sections.length >= 2) {
      body = body.replace('</h1>', () => '</h1><details class="chapter-contents">' +
        '<summary>В этой главе</summary><ol>' + sections.join('') + '</ol></details>');
    }
    const widget = readFileSync(join(root, 'widgets', relative.replace(/\.md$/, '.html')), 'utf8');
    assert.equal(body.split(marker).length, 2, 'Точка вставки: ' + relative);
    body = body.replace(marker, () => '<div id="practice">' + widget + '</div>');
  } else {
    for (const [slug, label] of navigation) {
      body = body.replace('<h2>' + label + '</h2>', '<h2 id="' + slug + '">' + label + '</h2>');
    }
  }
  const nav = group
    ? '<nav class="reader-nav"><a href="../index.html">Оглавление</a><span> / </span><a href="../index.html#' + group[0] + '">' + group[1] + '</a><a class="jump" href="#practice">К опыту</a></nav>'
    : '<nav class="reader-nav" aria-label="Разделы">' + navigation.map(([slug,label]) => '<a href="#' + slug + '">' + label + '</a>').join(' ') + '</nav>';
  write(group ? relative.replace(/\.md$/, '.html') : 'index.html',
    '<!doctype html>\n<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    escape(title) + ' · Справочник ЦПМ</title><link rel="stylesheet" href="' + (group ? '../' : '') +
    'style.css"></head><body><main class="reader">' + nav + '<article>' + body + '</article></main></body></html>\n');
}

build('README.md', null);
for (const group of sections) {
  for (const name of readdirSync(join(source, group[0])).filter(name => name.endsWith('.md'))) {
    build(group[0] + '/' + name, group);
  }
}
for (const dir of readdirSync(join(source, 'assets'))) {
  for (const file of readdirSync(join(source, 'assets', dir))) {
    const rel = join('assets', dir, file);
    write(rel, readFileSync(join(source, rel)));
  }
}
for (const [name, chapter] of Object.entries(legacy)) {
  const url = chapter + '#practice';
  write(name, '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=' + url + '"><title>Опыт в главе</title><p><a href="' + url + '">Открыть опыт в тексте главы</a></p></html>\n');
}
write('.nojekyll', '');
