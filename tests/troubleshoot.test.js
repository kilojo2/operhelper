const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'src', 'index.html'), 'utf8');
const appSource = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');

const manualsSandbox = Object.create(null);
vm.runInNewContext(fs.readFileSync(path.join(root, 'src', 'lib', 'manuals-data.js'), 'utf8'), manualsSandbox);
const manuals = manualsSandbox.ManualsData;

require('../src/lib/troubleshoot-data.js');
const Troubleshoot = require('../src/lib/troubleshoot.js');
const { situations } = globalThis.TroubleshootData;

test('four situations from the request are present', () => {
  assert.deepEqual(situations.map((s) => s.title),
    ['Забанили', 'Упал онлайн', 'Не работает игрушка', 'Проблемы с мембером']);
});

test('every situation is well formed and links to existing manuals', () => {
  const kinds = new Set(['steps', 'list', 'cases', 'text']);
  for (const situation of situations) {
    assert.ok(situation.id && situation.lead && situation.icon, situation.title);
    assert.ok(situation.keywords.length >= 5, `${situation.title}: мало ключевых слов`);
    assert.ok(situation.blocks.length >= 2, `${situation.title}: мало блоков`);
    for (const block of situation.blocks) {
      assert.ok(kinds.has(block.kind), `${situation.title}: неизвестный блок ${block.kind}`);
      assert.ok(block.title && block.source, `${situation.title}: у блока нет заголовка или источника`);
      if (block.kind === 'text') assert.ok(block.text);
      else if (block.kind === 'cases') block.items.forEach((item) => assert.ok(item.q && item.a.length));
      else block.items.forEach((item) => assert.ok(typeof item === 'string' && item.trim()));
    }
    assert.ok(situation.links.length >= 1);
    for (const link of situation.links) {
      assert.ok(manuals.articles[link.slug], `${situation.title}: нет статьи ${link.slug}`);
    }
  }
});

test('search finds situations by everyday words', () => {
  const first = (query) => Troubleshoot.search(query)[0].situation.id;
  assert.equal(Troubleshoot.search(''), null);
  assert.equal(first('забанили'), 'ban');
  assert.equal(first('аккаунт заблокировали'), 'ban');
  assert.equal(first('мало зрителей'), 'online');
  assert.equal(first('упал онлайн'), 'online');
  assert.equal(first('не работает игрушка'), 'toy');
  assert.equal(first('lovense не вибрирует'), 'toy');
  assert.equal(first('просит бесплатно'), 'member');
  assert.equal(first('мембер грубит'), 'member');
  assert.deepEqual(Troubleshoot.search('абракадабра'), []);
});

test('search opens the matching case inside a situation', () => {
  const caseTitle = (query) => {
    const hit = Troubleshoot.search(query)[0];
    const [blockIndex, itemIndex] = hit.cases[0].split(':').map(Number);
    return hit.situation.blocks[blockIndex].items[itemIndex].q;
  };
  assert.match(caseTitle('халява'), /халява/);
  assert.match(caseTitle('сними трусы'), /сними трусы/);
  assert.match(caseTitle('lovense не вибрирует'), /не вибрирует/);
  assert.match(caseTitle('нет денег'), /Нет денег/);
  assert.deepEqual(Troubleshoot.search('проблемы с мембером')[0].cases, []);
});

test('help tab is the last item of the left sidebar and is wired up', () => {
  const nav = html.slice(html.indexOf('<nav id="tabs">'), html.indexOf('</nav>'));
  const tabs = [...nav.matchAll(/data-tab="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(tabs[tabs.length - 1], 'help');
  assert.match(html, /<section id="tab-help" class="tab-page hidden">/);
  assert.match(html, /id="tsSearch"/);
  const manualsScript = html.indexOf('lib/manuals.js');
  const dataScript = html.indexOf('lib/troubleshoot-data.js');
  const uiScript = html.indexOf('lib/troubleshoot.js');
  assert.ok(manualsScript < dataScript && dataScript < uiScript);
  assert.match(appSource, /Troubleshoot\.onShow\(\)/);
});
