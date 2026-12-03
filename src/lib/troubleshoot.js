(function attachTroubleshoot(root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.Troubleshoot = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createTroubleshoot(root) {
  'use strict';

  const state = { initialized: false, query: '', openId: null, openCases: [] };

  /* ---------- Данные и поиск (без DOM, проверяется автотестами) ---------- */

  function situations() {
    const data = root.TroubleshootData;
    return data && Array.isArray(data.situations) ? data.situations : [];
  }

  function normalize(value) {
    return String(value || '')
      .toLocaleLowerCase('ru-RU')
      .replace(/ё/g, 'е')
      .replace(/[«»"“”„'’.,!?:;()[\]/\\—–-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Грубая основа слова: «забанили» → «забани», «игрушку» → «игруш».
  function stem(token) {
    if (token.length > 7) return token.slice(0, 6);
    if (token.length > 5) return token.slice(0, 5);
    return token;
  }

  function queryTokens(query) {
    return normalize(query).split(' ')
      .filter((token) => token.length >= 3 || /^[a-z0-9]{2,}$/.test(token))
      .map(stem);
  }

  function caseList(situation) {
    const list = [];
    situation.blocks.forEach((block, blockIndex) => {
      if (block.kind !== 'cases') return;
      block.items.forEach((item, itemIndex) => {
        list.push({
          key: `${blockIndex}:${itemIndex}`,
          q: item.q,
          text: normalize([item.q, item.note || '', (item.a || []).join(' ')].join(' '))
        });
      });
    });
    return list;
  }

  function blockText(block) {
    if (block.kind === 'text') return block.text || '';
    return (block.items || []).map((item) => (typeof item === 'string'
      ? item : [item.q, item.note || '', (item.a || []).join(' ')].join(' '))).join(' ');
  }

  /* Возвращает null для пустого запроса, иначе найденные ситуации по убыванию релевантности.
     cases — ключи подходящих разборов внутри ситуации (их раскрываем сразу). */
  function search(query) {
    const tokens = queryTokens(query);
    if (!tokens.length) return null;
    const scored = situations().map((situation) => {
      const title = normalize(situation.title);
      const head = normalize([situation.title, situation.lead, (situation.keywords || []).join(' ')].join(' '));
      const body = normalize(situation.blocks.map(blockText).join(' '));
      let score = 0;
      let matched = 0;
      tokens.forEach((token) => {
        if (head.includes(token)) { score += 3; matched += 1; }
        else if (body.includes(token)) { score += 1; matched += 1; }
      });

      // Слова, которых нет в названии ситуации, уточняют, какой разбор открыть.
      const specific = tokens.filter((token) => !title.includes(token));
      const cases = caseList(situation);
      let best = [];
      if (specific.length && cases.length) {
        const weights = specific.map((token) => {
          const count = cases.filter((item) => item.text.includes(token)).length;
          return count ? 1 / count : 0;
        });
        let top = 0;
        cases.forEach((item) => {
          const caseScore = specific.reduce((sum, token, i) => sum + (item.text.includes(token) ? weights[i] : 0), 0);
          if (caseScore > top + 1e-9) { top = caseScore; best = [item.key]; }
          else if (caseScore > 0 && Math.abs(caseScore - top) < 1e-9) best.push(item.key);
        });
        if (best.length === cases.length) best = [];
      }
      return { situation, score, all: matched === tokens.length, cases: best };
    });
    let hits = scored.filter((entry) => entry.all && entry.score > 0);
    if (!hits.length) hits = scored.filter((entry) => entry.score > 0);
    return hits.sort((a, b) => b.score - a.score);
  }

  /* ---------- Интерфейс ---------- */

  function byId(id) {
    return root.document.getElementById(id);
  }

  function el(tag, className, text) {
    const node = root.document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function icon(name, className) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = root.document.createElementNS(ns, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    if (className) svg.setAttribute('class', className);
    const use = root.document.createElementNS(ns, 'use');
    use.setAttribute('href', '#' + name);
    svg.appendChild(use);
    return svg;
  }

  function manualTitle(slug) {
    const data = root.ManualsData;
    const article = data && data.articles && data.articles[slug];
    return article ? article.title : null;
  }

  function openManual(slug) {
    if (typeof root.switchTab === 'function') root.switchTab('manuals');
    if (root.Manuals) root.Manuals.openArticle(slug);
  }

  function searchInManuals(query) {
    if (typeof root.switchTab === 'function') root.switchTab('manuals');
    const input = byId('manualsSearch');
    if (!input) return;
    root.setTimeout(() => {
      input.value = query;
      input.dispatchEvent(new root.Event('input', { bubbles: true }));
      input.focus();
    }, 0);
  }

  function findSituation(id) {
    return situations().find((item) => item.id === id) || null;
  }

  function openSituation(id, cases) {
    state.openId = id;
    state.openCases = cases || [];
    render();
    const page = byId('tab-help');
    if (page) page.scrollTop = 0;
    const heading = byId('tsDetailTitle');
    if (heading) heading.focus({ preventScroll: true });
  }

  function closeSituation() {
    const id = state.openId;
    state.openId = null;
    state.openCases = [];
    render();
    const card = root.document.querySelector(`.ts-card[data-id="${id}"]`);
    if (card) card.focus({ preventScroll: false });
  }

  function renderChips() {
    const box = byId('tsChips');
    if (!box) return;
    box.replaceChildren();
    situations().forEach((situation) => {
      const chip = el('button', 'pill ts-chip tone-' + situation.tone);
      chip.type = 'button';
      chip.append(icon(situation.icon, 'ts-chip-icon'), el('span', '', situation.title));
      chip.setAttribute('aria-pressed', String(state.openId === situation.id));
      chip.classList.toggle('active', state.openId === situation.id);
      chip.addEventListener('click', () => openSituation(situation.id));
      box.appendChild(chip);
    });
  }

  function renderList(rootBox) {
    const results = search(state.query);
    const list = results || situations().map((situation) => ({ situation, cases: [] }));

    if (results && !results.length) {
      const empty = el('div', 'ts-empty card');
      empty.append(
        el('h3', '', 'No ready solution'),
        el('p', 'hint', 'Try other words or search all the manuals — there are more than 50 articles.')
      );
      const button = el('button', 'btn primary', `Search “${state.query.trim()}” in the manuals`);
      button.type = 'button';
      button.addEventListener('click', () => searchInManuals(state.query.trim()));
      empty.appendChild(button);
      rootBox.appendChild(empty);
      return;
    }

    if (results && !results.some((entry) => entry.all)) {
      const fuzzy = el('div', 'ts-fuzzy');
      fuzzy.appendChild(el('span', '', 'No exact match — showing similar ones.'));
      const button = el('button', 'btn ghost small', `Search “${state.query.trim()}” in the manuals`);
      button.type = 'button';
      button.addEventListener('click', () => searchInManuals(state.query.trim()));
      fuzzy.appendChild(button);
      rootBox.appendChild(fuzzy);
    }

    const grid = el('div', 'ts-grid');
    list.forEach(({ situation, cases }) => {
      const card = el('article', 'ts-card tone-' + situation.tone);
      card.tabIndex = 0;
      card.dataset.id = situation.id;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `${situation.title}: open the solution`);
      const head = el('div', 'ts-card-head');
      const badge = el('span', 'ts-icon');
      badge.appendChild(icon(situation.icon));
      head.append(badge, el('h3', '', situation.title));
      card.append(head, el('p', 'ts-card-lead', situation.lead));

      if (cases && cases.length) {
        const matches = el('div', 'ts-matches');
        matches.appendChild(el('span', 'ts-matches-label', 'Similar to:'));
        caseList(situation).filter((item) => cases.includes(item.key)).forEach((item) => {
          const link = el('button', 'ts-match', item.q);
          link.type = 'button';
          link.addEventListener('click', (event) => {
            event.stopPropagation();
            openSituation(situation.id, [item.key]);
          });
          matches.appendChild(link);
        });
        card.appendChild(matches);
      }

      const more = el('span', 'ts-card-more');
      more.append(el('span', '', 'What to do'), icon('ui-arrow-right'));
      card.appendChild(more);
      card.addEventListener('click', () => openSituation(situation.id, cases));
      card.addEventListener('keydown', (event) => {
        if (event.target !== card) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openSituation(situation.id, cases);
        }
      });
      grid.appendChild(card);
    });
    rootBox.appendChild(grid);

    // Подходящие статьи из всех мануалов — когда ищут словами.
    if (results && root.Manuals && root.ManualsData && typeof root.Manuals.searchArticles === 'function') {
      // Сначала по всей фразе, потом по отдельным словам (например, «obs»).
      const seen = new Set();
      const articles = [];
      const words = [state.query].concat(normalize(state.query).split(' ').filter((word) => word.length >= 3));
      words.forEach((word) => {
        root.Manuals.searchArticles(root.ManualsData, word, 4).forEach((article) => {
          if (articles.length < 4 && !seen.has(article.slug)) { seen.add(article.slug); articles.push(article); }
        });
      });
      if (articles.length) {
        const box = el('div', 'ts-also');
        box.appendChild(el('h4', '', 'More in the manuals'));
        const row = el('div', 'ts-links');
        articles.forEach((article) => row.appendChild(manualLink(article.slug, article.description || '')));
        box.appendChild(row);
        rootBox.appendChild(box);
      }
    }
  }

  function manualLink(slug, why) {
    const button = el('button', 'ts-link');
    button.type = 'button';
    const copy = el('span', 'ts-link-copy');
    copy.append(el('strong', '', manualTitle(slug) || slug));
    if (why) copy.append(el('small', '', why));
    button.append(icon('nav-book', 'ts-link-icon'), copy, icon('ui-arrow-right', 'ts-link-arrow'));
    button.addEventListener('click', () => openManual(slug));
    return button;
  }

  function sourceTag(source) {
    if (!source) return null;
    const isTip = source === 'recommendation';
    return el('span', 'ts-source' + (isTip ? ' is-tip' : ''),
      isTip ? 'Recommendation — not covered in the manuals' : `From the manual: ${source}`);
  }

  function renderBlock(block, blockIndex) {
    const card = el('section', 'card ts-block ts-block-' + block.kind);
    const head = el('div', 'ts-block-head');
    head.appendChild(el('h3', '', block.title));
    const tag = sourceTag(block.source);
    if (tag) head.appendChild(tag);
    card.appendChild(head);

    if (block.kind === 'steps') {
      const list = el('ol', 'ts-steps');
      block.items.forEach((item) => list.appendChild(el('li', '', item)));
      card.appendChild(list);
    } else if (block.kind === 'list') {
      const list = el('ul', 'ts-list');
      block.items.forEach((item) => list.appendChild(el('li', '', item)));
      card.appendChild(list);
    } else if (block.kind === 'cases') {
      const list = el('div', 'ts-cases');
      block.items.forEach((item, itemIndex) => {
        const details = el('details', 'ts-case');
        if (state.openCases.includes(`${blockIndex}:${itemIndex}`)) details.open = true;
        details.appendChild(el('summary', '', item.q));
        const body = el('div', 'ts-case-body');
        if (item.note) body.appendChild(el('p', 'ts-case-note', item.note));
        const answers = el('ul', 'ts-list');
        (item.a || []).forEach((answer) => answers.appendChild(el('li', '', answer)));
        body.appendChild(answers);
        details.appendChild(body);
        list.appendChild(details);
      });
      card.appendChild(list);
    } else {
      card.appendChild(el('p', 'ts-text', block.text || ''));
    }
    return card;
  }

  function renderDetail(rootBox, situation) {
    const back = el('button', 'btn ghost small ts-back', '← All situations');
    back.type = 'button';
    back.addEventListener('click', closeSituation);
    rootBox.appendChild(back);

    const head = el('header', 'ts-detail-head tone-' + situation.tone);
    const badge = el('span', 'ts-icon big');
    badge.appendChild(icon(situation.icon));
    const copy = el('div', 'ts-detail-copy');
    const title = el('h2', '', situation.title);
    title.id = 'tsDetailTitle';
    title.tabIndex = -1;
    copy.append(title, el('p', 'page-desc', situation.lead));
    head.append(badge, copy);
    rootBox.appendChild(head);

    const blocks = el('div', 'ts-blocks');
    situation.blocks.forEach((block, index) => blocks.appendChild(renderBlock(block, index)));
    rootBox.appendChild(blocks);

    if (situation.links && situation.links.length) {
      const box = el('div', 'ts-also');
      box.appendChild(el('h4', '', 'More in the manuals'));
      const row = el('div', 'ts-links');
      situation.links.filter((link) => manualTitle(link.slug))
        .forEach((link) => row.appendChild(manualLink(link.slug, link.why)));
      box.appendChild(row);
      rootBox.appendChild(box);
    }
  }

  function render() {
    const rootBox = byId('tsRoot');
    if (!rootBox) return;
    renderChips();
    rootBox.replaceChildren();
    const situation = state.openId ? findSituation(state.openId) : null;
    if (situation) renderDetail(rootBox, situation);
    else renderList(rootBox);
  }

  function init() {
    if (state.initialized) return true;
    const input = byId('tsSearch');
    if (!input || !byId('tsRoot')) return false;
    let timer = null;
    input.addEventListener('input', () => {
      state.query = input.value;
      root.clearTimeout(timer);
      timer = root.setTimeout(() => {
        state.openId = null;
        state.openCases = [];
        render();
      }, 120);
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        root.clearTimeout(timer);
        input.value = '';
        state.query = '';
        state.openId = null;
        render();
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        root.clearTimeout(timer);
        state.query = input.value;
        const results = search(state.query);
        if (results && results.length) openSituation(results[0].situation.id, results[0].cases);
        else render();
      }
    });
    state.initialized = true;
    render();
    return true;
  }

  function onShow() {
    if (!state.initialized) init();
    const input = byId('tsSearch');
    const finePointer = root.matchMedia && root.matchMedia('(pointer: fine)').matches;
    if (input && finePointer && !state.openId) input.focus({ preventScroll: true });
  }

  if (root.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  return Object.freeze({ init, onShow, search, normalize, openSituation });
});
