(function showResults() {
  'use strict';

  const API = '/api/quiz/results';
  const state = { results: [], quizzes: [], view: 'attempts', expanded: new Set() };
  const $ = (id) => document.getElementById(id);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  const pad = (n) => String(n).padStart(2, '0');
  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  function formatDuration(sec) {
    if (sec == null || !Number.isFinite(Number(sec))) return '—';
    sec = Number(sec);
    if (sec < 60) return `${sec} s`;
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return h ? `${h} h ${m} min` : `${m} min ${pad(s)} s`;
  }
  function plural(n, one, few, many) {
    return Number(n) === 1 ? one : many;
  }
  function parseAgent(ua) {
    ua = String(ua || '');
    if (!ua) return '—';
    const browser = /YaBrowser/.test(ua) ? 'Yandex Browser' : /Edg\//.test(ua) ? 'Edge' :
      /OPR\/|Opera/.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' :
      /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' :
      /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' :
      /Linux/.test(ua) ? 'Linux' : '';
    const mobile = /Mobile|Android|iPhone/.test(ua) ? ' · phone' : '';
    return `${browser}${os ? ' · ' + os : ''}${mobile}`;
  }
  function userLink(username) {
    const link = el('a', 'sr-user', '@' + username);
    link.href = 'https://t.me/' + encodeURIComponent(username);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.addEventListener('click', (event) => event.stopPropagation());
    return link;
  }
  function badge(passed) {
    return el('span', 'sr-badge ' + (passed ? 'ok' : 'bad'), passed ? 'Passed' : 'Failed');
  }
  function scoreCell(r) {
    const wrap = el('div', 'sr-score');
    wrap.append(el('strong', '', `${r.correct}/${r.total}`), el('span', '', `${r.percent}%`));
    const bar = el('div', 'sr-bar');
    const fill = el('span', r.passed ? 'ok' : 'bad');
    fill.style.width = r.percent + '%';
    bar.appendChild(fill);
    wrap.appendChild(bar);
    return wrap;
  }
  function quizTitle(slug, fallback) {
    const quiz = state.quizzes.find((q) => q.slug === slug);
    return quiz ? quiz.title : fallback || slug;
  }

  function filtered() {
    const user = $('srUser').value.trim().replace(/^@+/, '').toLowerCase();
    const quiz = $('srQuiz').value;
    const passed = $('srPassed').value;
    const period = Number($('srPeriod').value);
    let from = 0;
    if (period === 1) { const d = new Date(); d.setHours(0, 0, 0, 0); from = d.getTime(); }
    else if (period) from = Date.now() - period * 86400000;
    return state.results.filter((r) =>
      (!user || r.username.toLowerCase().includes(user)) &&
      (!quiz || r.quizSlug === quiz) &&
      (passed === '' || String(Number(r.passed)) === passed) &&
      (!from || new Date(r.createdAt).getTime() >= from));
  }

  function attemptNumbers() {
    const counter = new Map();
    const numbers = new Map();
    [...state.results].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id)
      .forEach((r) => {
        const key = r.username.toLowerCase() + '|' + r.quizSlug;
        const n = (counter.get(key) || 0) + 1;
        counter.set(key, n);
        numbers.set(r.id, n);
      });
    return numbers;
  }

  function renderSummary(list) {
    const box = $('srSummary');
    box.replaceChildren();
    const users = new Set(list.map((r) => r.username.toLowerCase()));
    const passed = list.filter((r) => r.passed).length;
    const avg = list.length ? Math.round(list.reduce((s, r) => s + r.percent, 0) / list.length) : 0;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayCount = list.filter((r) => new Date(r.createdAt) >= today).length;
    const avgTime = list.filter((r) => r.durationSec != null);
    const cards = [
      ['Attempts', String(list.length)],
      ['Operators', String(users.size)],
      ['Passed', list.length ? `${passed} · ${Math.round((passed / list.length) * 100)}%` : '—'],
      ['Average score', list.length ? avg + '%' : '—'],
      ['Average time', avgTime.length ? formatDuration(Math.round(avgTime.reduce((s, r) => s + r.durationSec, 0) / avgTime.length)) : '—'],
      ['Today', String(todayCount)]
    ];
    cards.forEach(([label, value]) => {
      const card = el('div', 'sr-card');
      card.append(el('span', '', label), el('strong', '', value));
      box.appendChild(card);
    });
  }

  function renderDetails(r) {
    const box = el('div', 'sr-details');
    const meta = el('dl', 'sr-meta');
    [
      ['Operator', '@' + r.username],
      ['Test', quizTitle(r.quizSlug, r.quizTitle)],
      ['Started', formatDate(r.startedAt)],
      ['Finished', formatDate(r.finishedAt || r.createdAt)],
      ['Completion time', formatDuration(r.durationSec)],
      ['Test entries', r.sessions ? `${r.sessions}${r.sessions > 1 ? ' (left and came back)' : ''}` : '—'],
      ['Mistakes', String(r.total - r.correct)],
      ['Location', [r.city, r.country].filter(Boolean).join(', ') || '—'],
      ['Device', parseAgent(r.userAgent)],
      ['Record ID', '#' + r.id]
    ].forEach(([k, v]) => {
      const pair = el('div', 'sr-meta-item');
      pair.append(el('dt', '', k), el('dd', '', v));
      meta.appendChild(pair);
    });
    box.appendChild(meta);

    const list = el('ol', 'sr-questions');
    (r.details || []).forEach((q) => {
      const item = el('li', 'sr-q ' + (q.isCorrect ? 'ok' : 'bad'));
      const head = el('div', 'sr-q-head');
      head.append(
        el('span', 'sr-q-mark', q.isCorrect ? '✓' : '✕'),
        el('strong', '', `${q.n}. ${q.question}`),
        el('span', 'sr-q-time', q.seconds != null ? formatDuration(q.seconds) : '')
      );
      item.appendChild(head);
      const answers = el('ul', 'sr-q-answers');
      (q.answers || []).forEach((answer, index) => {
        const isCorrect = index === q.correctIndex;
        const isChosen = index === q.chosenIndex;
        const li = el('li', (isCorrect ? 'correct ' : '') + (isChosen && !isCorrect ? 'wrong' : ''));
        li.append(el('span', 'sr-letter', String.fromCharCode(65 + index)), el('span', '', answer));
        if (isChosen) li.appendChild(el('em', '', isCorrect ? 'operator’s answer · correct' : 'operator’s answer'));
        else if (isCorrect) li.appendChild(el('em', '', 'correct answer'));
        answers.appendChild(li);
      });
      if (q.chosenIndex == null) answers.appendChild(el('li', 'wrong', 'The operator did not answer'));
      item.appendChild(answers);
      list.appendChild(item);
    });
    box.appendChild(list);
    return box;
  }

  function renderAttempts(list) {
    const view = $('srView');
    const numbers = attemptNumbers();
    const table = el('table', 'sr-table');
    const head = el('thead');
    const hr = el('tr');
    ['Date', 'Operator', 'Test', 'Result', 'Total', 'Time', 'Attempt', ''].forEach((h) => hr.appendChild(el('th', '', h)));
    head.appendChild(hr);
    table.appendChild(head);
    const body = el('tbody');
    list.forEach((r) => {
      const row = el('tr', 'sr-row' + (state.expanded.has(r.id) ? ' open' : ''));
      const userCell = el('td');
      userCell.appendChild(userLink(r.username));
      const scoreTd = el('td');
      scoreTd.appendChild(scoreCell(r));
      const passTd = el('td');
      passTd.appendChild(badge(r.passed));
      const n = numbers.get(r.id) || 1;
      row.append(
        el('td', 'sr-date', formatDate(r.createdAt)),
        userCell,
        el('td', '', quizTitle(r.quizSlug, r.quizTitle)),
        scoreTd,
        passTd,
        el('td', '', formatDuration(r.durationSec)),
        el('td', '', `№${n}`),
        el('td', 'sr-chevron', state.expanded.has(r.id) ? '▴' : '▾')
      );
      row.addEventListener('click', () => {
        if (state.expanded.has(r.id)) state.expanded.delete(r.id); else state.expanded.add(r.id);
        render();
      });
      body.appendChild(row);
      if (state.expanded.has(r.id)) {
        const detailRow = el('tr', 'sr-detail-row');
        const td = el('td');
        td.colSpan = 8;
        td.appendChild(renderDetails(r));
        detailRow.appendChild(td);
        body.appendChild(detailRow);
      }
    });
    table.appendChild(body);
    const wrap = el('div', 'sr-table-wrap');
    wrap.appendChild(table);
    view.appendChild(wrap);
  }

  function renderOperators(list) {
    const view = $('srView');
    const byUser = new Map();
    list.forEach((r) => {
      const key = r.username.toLowerCase();
      if (!byUser.has(key)) byUser.set(key, { username: r.username, items: [] });
      byUser.get(key).items.push(r);
    });
    const users = [...byUser.values()].sort((a, b) =>
      b.items[0].createdAt.localeCompare(a.items[0].createdAt));
    users.forEach((u) => {
      const card = el('article', 'sr-op');
      const head = el('header', 'sr-op-head');
      const passedSlugs = new Set(u.items.filter((r) => r.passed).map((r) => r.quizSlug));
      const avg = Math.round(u.items.reduce((s, r) => s + r.percent, 0) / u.items.length);
      const title = el('div');
      title.appendChild(userLink(u.username));
      title.appendChild(el('small', '', `last activity ${formatDate(u.items[0].createdAt)}`));
      const stats = el('div', 'sr-op-stats');
      stats.append(
        el('span', '', `${u.items.length} ${plural(u.items.length, 'attempt', 'attempts', 'attempts')}`),
        el('span', '', `tests passed: ${passedSlugs.size} of ${state.quizzes.length}`),
        el('span', '', `average score ${avg}%`)
      );
      head.append(title, stats);
      card.appendChild(head);

      const table = el('table', 'sr-table compact');
      const hr = el('tr');
      ['Test', 'Best', 'Latest', 'Attempts', 'Status'].forEach((h) => hr.appendChild(el('th', '', h)));
      const thead = el('thead'); thead.appendChild(hr); table.appendChild(thead);
      const tbody = el('tbody');
      state.quizzes.forEach((quiz) => {
        const attempts = u.items.filter((r) => r.quizSlug === quiz.slug);
        const row = el('tr');
        row.appendChild(el('td', '', quiz.title));
        if (!attempts.length) {
          row.append(el('td', 'muted', '—'), el('td', 'muted', '—'), el('td', 'muted', '0'));
          const td = el('td'); td.appendChild(el('span', 'sr-badge none', 'Not taken')); row.appendChild(td);
        } else {
          const best = attempts.reduce((a, b) => (b.percent > a.percent ? b : a));
          const last = attempts[0];
          row.append(
            el('td', '', `${best.correct}/${best.total} · ${best.percent}%`),
            el('td', '', `${last.correct}/${last.total} · ${formatDate(last.createdAt)}`),
            el('td', '', String(attempts.length))
          );
          const td = el('td'); td.appendChild(badge(attempts.some((r) => r.passed))); row.appendChild(td);
        }
        tbody.appendChild(row);
      });
      table.appendChild(tbody);
      const wrap = el('div', 'sr-table-wrap');
      wrap.appendChild(table);
      card.appendChild(wrap);
      view.appendChild(card);
    });
  }

  function renderQuizzes(list) {
    const view = $('srView');
    state.quizzes.forEach((quiz) => {
      const attempts = list.filter((r) => r.quizSlug === quiz.slug);
      const card = el('article', 'sr-op');
      const head = el('header', 'sr-op-head');
      const title = el('div');
      title.append(el('strong', 'sr-quiz-title', quiz.title), el('small', '', `${quiz.questions} questions`));
      const stats = el('div', 'sr-op-stats');
      if (attempts.length) {
        const passed = attempts.filter((r) => r.passed).length;
        const users = new Set(attempts.map((r) => r.username.toLowerCase()));
        stats.append(
          el('span', '', `${attempts.length} ${plural(attempts.length, 'attempt', 'attempts', 'attempts')}`),
          el('span', '', `${users.size} ${plural(users.size, 'operator', 'operators', 'operators')}`),
          el('span', '', `passed ${Math.round((passed / attempts.length) * 100)}%`),
          el('span', '', `average score ${Math.round(attempts.reduce((s, r) => s + r.percent, 0) / attempts.length)}%`)
        );
      } else {
        stats.appendChild(el('span', '', 'no one has taken it yet'));
      }
      head.append(title, stats);
      card.appendChild(head);

      if (attempts.length) {
        const wrong = new Map();
        attempts.forEach((r) => (r.details || []).forEach((q) => {
          const entry = wrong.get(q.question) || { question: q.question, n: q.n, wrong: 0, total: 0, picks: new Map(), correct: (q.answers || [])[q.correctIndex] };
          entry.total += 1;
          if (!q.isCorrect) {
            entry.wrong += 1;
            const pick = q.chosenIndex != null ? (q.answers || [])[q.chosenIndex] : 'no answer';
            entry.picks.set(pick, (entry.picks.get(pick) || 0) + 1);
          }
          wrong.set(q.question, entry);
        }));
        const hardest = [...wrong.values()].filter((e) => e.wrong).sort((a, b) => b.wrong / b.total - a.wrong / a.total).slice(0, 6);
        const box = el('div', 'sr-hard');
        box.appendChild(el('h4', '', hardest.length ? 'Hardest questions' : 'No mistakes yet'));
        hardest.forEach((e) => {
          const item = el('div', 'sr-hard-item');
          const topPick = [...e.picks.entries()].sort((a, b) => b[1] - a[1])[0];
          item.append(
            el('strong', '', `${e.n}. ${e.question}`),
            el('span', 'bad', `Got it wrong ${Math.round((e.wrong / e.total) * 100)}% (${e.wrong} of ${e.total})`),
            el('span', '', `Common wrong answer: ${topPick ? topPick[0] : '—'}`),
            el('span', 'ok', `Correct: ${e.correct || '—'}`)
          );
          box.appendChild(item);
        });
        card.appendChild(box);
      }
      view.appendChild(card);
    });
  }

  function render() {
    const list = filtered();
    renderSummary(list);
    const view = $('srView');
    view.replaceChildren();
    const status = $('srState');
    if (!state.results.length) {
      status.textContent = 'No results yet. They will appear when operators take the tests in the “Manuals” section.';
      status.classList.remove('hidden');
      return;
    }
    if (!list.length && state.view !== 'quizzes') {
      status.textContent = 'Nothing found for the selected filters.';
      status.classList.remove('hidden');
      return;
    }
    status.classList.add('hidden');
    if (state.view === 'operators') renderOperators(list);
    else if (state.view === 'quizzes') renderQuizzes(list);
    else renderAttempts(list);
  }

  function exportCsv() {
    const list = filtered();
    const numbers = attemptNumbers();
    const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const head = ['ID', 'Date', 'Telegram', 'Test', 'Correct', 'Total', 'Percent', 'Total', 'Attempt #',
      'Started', 'Finished', 'Duration, sec', 'Entries', 'Country', 'City', 'Device', 'Mistakes (question: answer → correct)'];
    const rows = list.map((r) => [
      r.id, formatDate(r.createdAt), '@' + r.username, quizTitle(r.quizSlug, r.quizTitle), r.correct, r.total,
      r.percent, r.passed ? 'Passed' : 'Failed', numbers.get(r.id) || 1, formatDate(r.startedAt),
      formatDate(r.finishedAt), r.durationSec, r.sessions, r.country, r.city, parseAgent(r.userAgent),
      (r.details || []).filter((q) => !q.isCorrect).map((q) =>
        `${q.n}. ${q.question}: ${q.chosenIndex != null ? q.answers[q.chosenIndex] : 'no answer'} → ${q.answers[q.correctIndex]}`).join(' | ')
    ]);
    const csv = '﻿' + [head, ...rows].map((row) => row.map(esc).join(';')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    const d = new Date();
    link.download = `quiz-results-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.csv`;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 1000);
  }

  async function load() {
    const status = $('srState');
    const button = $('srRefresh');
    button.disabled = true;
    try {
      const response = await fetch(API, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'HTTP ' + response.status);
      state.results = data.results || [];
      state.quizzes = (data.quizzes && data.quizzes.length) ? data.quizzes :
        Object.entries(window.ManualQuizzes || {}).map(([slug, q]) => ({ slug, title: q.title, questions: q.questions.length }));
      const select = $('srQuiz');
      const current = select.value;
      select.replaceChildren(el('option', '', 'All tests'));
      select.firstChild.value = '';
      state.quizzes.forEach((q) => {
        const option = el('option', '', q.title);
        option.value = q.slug;
        select.appendChild(option);
      });
      select.value = current;
      $('srUpdated').textContent = 'Updated ' + formatDate(new Date().toISOString()).split(' ')[1];
      render();
    } catch (error) {
      status.textContent = 'Could not load results: ' + (error.message || error);
      status.classList.remove('hidden');
    } finally {
      button.disabled = false;
    }
  }

  document.querySelectorAll('.sr-tab').forEach((tab) => tab.addEventListener('click', () => {
    document.querySelectorAll('.sr-tab').forEach((t) => t.classList.toggle('active', t === tab));
    state.view = tab.dataset.view;
    render();
  }));
  ['srUser', 'srQuiz', 'srPassed', 'srPeriod'].forEach((id) => $(id).addEventListener('input', render));
  $('srRefresh').addEventListener('click', load);
  $('srExport').addEventListener('click', exportCsv);
  setInterval(() => { if (!document.hidden) load(); }, 60000);
  load();
})();
