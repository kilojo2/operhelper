(function showResults() {
  'use strict';

  const API = '/api/quiz/results';
  const PASSWORD_KEY = 'oh_results_password'; // sessionStorage: до закрытия вкладки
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
    if (sec < 60) return `${sec} с`;
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return h ? `${h} ч ${m} мин` : `${m} мин ${pad(s)} с`;
  }
  function plural(n, one, few, many) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }
  function parseAgent(ua) {
    ua = String(ua || '');
    if (!ua) return '—';
    const browser = /YaBrowser/.test(ua) ? 'Яндекс Браузер' : /Edg\//.test(ua) ? 'Edge' :
      /OPR\/|Opera/.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' :
      /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Браузер';
    const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' :
      /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' :
      /Linux/.test(ua) ? 'Linux' : '';
    const mobile = /Mobile|Android|iPhone/.test(ua) ? ' · телефон' : '';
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
    return el('span', 'sr-badge ' + (passed ? 'ok' : 'bad'), passed ? 'Сдал' : 'Не сдал');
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
      ['Попыток', String(list.length)],
      ['Операторов', String(users.size)],
      ['Сдано', list.length ? `${passed} · ${Math.round((passed / list.length) * 100)}%` : '—'],
      ['Средний балл', list.length ? avg + '%' : '—'],
      ['Среднее время', avgTime.length ? formatDuration(Math.round(avgTime.reduce((s, r) => s + r.durationSec, 0) / avgTime.length)) : '—'],
      ['Сегодня', String(todayCount)]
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
      ['Оператор', '@' + r.username],
      ['Тест', quizTitle(r.quizSlug, r.quizTitle)],
      ['Начал', formatDate(r.startedAt)],
      ['Закончил', formatDate(r.finishedAt || r.createdAt)],
      ['Время прохождения', formatDuration(r.durationSec)],
      ['Заходов в тест', r.sessions ? `${r.sessions}${r.sessions > 1 ? ' (выходил и возвращался)' : ''}` : '—'],
      ['Ошибок', String(r.total - r.correct)],
      ['Откуда', [r.city, r.country].filter(Boolean).join(', ') || '—'],
      ['Устройство', parseAgent(r.userAgent)],
      ['ID записи', '#' + r.id]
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
        if (isChosen) li.appendChild(el('em', '', isCorrect ? 'ответ оператора · верно' : 'ответ оператора'));
        else if (isCorrect) li.appendChild(el('em', '', 'правильный ответ'));
        answers.appendChild(li);
      });
      if (q.chosenIndex == null) answers.appendChild(el('li', 'wrong', 'Оператор не ответил'));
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
    ['Дата', 'Оператор', 'Тест', 'Результат', 'Итог', 'Время', 'Попытка', ''].forEach((h) => hr.appendChild(el('th', '', h)));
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
      title.appendChild(el('small', '', `последняя активность ${formatDate(u.items[0].createdAt)}`));
      const stats = el('div', 'sr-op-stats');
      stats.append(
        el('span', '', `${u.items.length} ${plural(u.items.length, 'попытка', 'попытки', 'попыток')}`),
        el('span', '', `сдано тестов: ${passedSlugs.size} из ${state.quizzes.length}`),
        el('span', '', `средний балл ${avg}%`)
      );
      head.append(title, stats);
      card.appendChild(head);

      const table = el('table', 'sr-table compact');
      const hr = el('tr');
      ['Тест', 'Лучший', 'Последний', 'Попыток', 'Статус'].forEach((h) => hr.appendChild(el('th', '', h)));
      const thead = el('thead'); thead.appendChild(hr); table.appendChild(thead);
      const tbody = el('tbody');
      state.quizzes.forEach((quiz) => {
        const attempts = u.items.filter((r) => r.quizSlug === quiz.slug);
        const row = el('tr');
        row.appendChild(el('td', '', quiz.title));
        if (!attempts.length) {
          row.append(el('td', 'muted', '—'), el('td', 'muted', '—'), el('td', 'muted', '0'));
          const td = el('td'); td.appendChild(el('span', 'sr-badge none', 'Не проходил')); row.appendChild(td);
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
      title.append(el('strong', 'sr-quiz-title', quiz.title), el('small', '', `${quiz.questions} вопросов`));
      const stats = el('div', 'sr-op-stats');
      if (attempts.length) {
        const passed = attempts.filter((r) => r.passed).length;
        const users = new Set(attempts.map((r) => r.username.toLowerCase()));
        stats.append(
          el('span', '', `${attempts.length} ${plural(attempts.length, 'попытка', 'попытки', 'попыток')}`),
          el('span', '', `${users.size} ${plural(users.size, 'оператор', 'оператора', 'операторов')}`),
          el('span', '', `сдали ${Math.round((passed / attempts.length) * 100)}%`),
          el('span', '', `средний балл ${Math.round(attempts.reduce((s, r) => s + r.percent, 0) / attempts.length)}%`)
        );
      } else {
        stats.appendChild(el('span', '', 'ещё никто не проходил'));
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
            const pick = q.chosenIndex != null ? (q.answers || [])[q.chosenIndex] : 'нет ответа';
            entry.picks.set(pick, (entry.picks.get(pick) || 0) + 1);
          }
          wrong.set(q.question, entry);
        }));
        const hardest = [...wrong.values()].filter((e) => e.wrong).sort((a, b) => b.wrong / b.total - a.wrong / a.total).slice(0, 6);
        const box = el('div', 'sr-hard');
        box.appendChild(el('h4', '', hardest.length ? 'Самые сложные вопросы' : 'Ошибок пока нет'));
        hardest.forEach((e) => {
          const item = el('div', 'sr-hard-item');
          const topPick = [...e.picks.entries()].sort((a, b) => b[1] - a[1])[0];
          item.append(
            el('strong', '', `${e.n}. ${e.question}`),
            el('span', 'bad', `Ошибаются ${Math.round((e.wrong / e.total) * 100)}% (${e.wrong} из ${e.total})`),
            el('span', '', `Частый неверный ответ: ${topPick ? topPick[0] : '—'}`),
            el('span', 'ok', `Правильно: ${e.correct || '—'}`)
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
      status.textContent = 'Пока нет ни одного результата. Они появятся, когда операторы пройдут тесты в разделе «Мануалы».';
      status.classList.remove('hidden');
      return;
    }
    if (!list.length && state.view !== 'quizzes') {
      status.textContent = 'По выбранным фильтрам ничего не найдено.';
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
    const head = ['ID', 'Дата', 'Telegram', 'Тест', 'Верно', 'Всего', 'Процент', 'Итог', 'Попытка №',
      'Начал', 'Закончил', 'Длительность, сек', 'Заходов', 'Страна', 'Город', 'Устройство', 'Ошибки (вопрос: ответ → правильно)'];
    const rows = list.map((r) => [
      r.id, formatDate(r.createdAt), '@' + r.username, quizTitle(r.quizSlug, r.quizTitle), r.correct, r.total,
      r.percent, r.passed ? 'Сдал' : 'Не сдал', numbers.get(r.id) || 1, formatDate(r.startedAt),
      formatDate(r.finishedAt), r.durationSec, r.sessions, r.country, r.city, parseAgent(r.userAgent),
      (r.details || []).filter((q) => !q.isCorrect).map((q) =>
        `${q.n}. ${q.question}: ${q.chosenIndex != null ? q.answers[q.chosenIndex] : 'нет ответа'} → ${q.answers[q.correctIndex]}`).join(' | ')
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

  let password = '';
  try { password = sessionStorage.getItem(PASSWORD_KEY) || ''; } catch { /* storage отключён */ }

  function setPassword(value) {
    password = value;
    try {
      if (value) sessionStorage.setItem(PASSWORD_KEY, value);
      else sessionStorage.removeItem(PASSWORD_KEY);
    } catch { /* пароль проживёт до перезагрузки страницы */ }
  }

  function showLogin(message) {
    setPassword('');
    state.results = [];
    ['srSummary', 'srView'].forEach((id) => $(id).replaceChildren());
    $('srContent').classList.add('hidden');
    $('srActions').classList.add('hidden');
    $('srLogin').classList.remove('hidden');
    $('srLoginError').textContent = message || '';
    $('srPassword').value = '';
    $('srPassword').focus();
  }

  function showContent() {
    $('srLogin').classList.add('hidden');
    $('srContent').classList.remove('hidden');
    $('srActions').classList.remove('hidden');
  }

  async function load() {
    if (!password) return showLogin();
    const sent = password;
    const status = $('srState');
    const button = $('srRefresh');
    button.disabled = true;
    try {
      const response = await fetch(API, {
        cache: 'no-store',
        headers: { Authorization: 'Bearer ' + encodeURIComponent(sent) }
      });
      const data = await response.json();
      if (password !== sent) return; // за время запроса вышли или сменили пароль
      if (response.status === 401) return showLogin('Неверный пароль.');
      if (data.code === 'password_not_set') return showLogin(data.error);
      showContent();
      if (!response.ok || !data.ok) throw new Error(data.error || 'HTTP ' + response.status);
      state.results = data.results || [];
      state.quizzes = (data.quizzes && data.quizzes.length) ? data.quizzes :
        Object.entries(window.ManualQuizzes || {}).map(([slug, q]) => ({ slug, title: q.title, questions: q.questions.length }));
      const select = $('srQuiz');
      const current = select.value;
      select.replaceChildren(el('option', '', 'Все тесты'));
      select.firstChild.value = '';
      state.quizzes.forEach((q) => {
        const option = el('option', '', q.title);
        option.value = q.slug;
        select.appendChild(option);
      });
      select.value = current;
      $('srUpdated').textContent = 'Обновлено ' + formatDate(new Date().toISOString()).split(' ')[1];
      render();
    } catch (error) {
      showContent();
      status.textContent = 'Не удалось загрузить результаты: ' + (error.message || error);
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
  $('srLogin').addEventListener('submit', async (event) => {
    event.preventDefault();
    const value = $('srPassword').value.trim();
    if (!value) return;
    $('srLoginBtn').disabled = true;
    $('srLoginError').textContent = '';
    setPassword(value);
    await load();
    $('srLoginBtn').disabled = false;
  });
  $('srLogout').addEventListener('click', () => showLogin());
  $('srRefresh').addEventListener('click', load);
  $('srExport').addEventListener('click', exportCsv);
  setInterval(() => { if (!document.hidden && password) load(); }, 60000);
  load();
})();
