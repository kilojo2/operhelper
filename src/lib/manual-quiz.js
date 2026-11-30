(function attachManualQuiz(root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ManualQuiz = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createManualQuiz(root) {
  'use strict';

  const RESULTS_KEY = 'oh_manual_quiz_v1';
  const STATE_KEY = 'oh_manual_quiz_state_v1';
  const OUTBOX_KEY = 'oh_manual_quiz_outbox_v1';
  const SUBMIT_URL = '/api/quiz/results';
  const PASS_RATIO = 0.7;
  // Расписание — в lib/quiz-schedule.js (общее с сервером): обычно 10:00–23:00 МСК
  // плюс разовые окна, когда тесты открыты без перерыва.
  const HOURS_TEXT = '10:00–23:00 МСК';
  let active = null;

  // Запасной вариант, если файл расписания не загрузился: только обычные часы.
  const FALLBACK_SCHEDULE = {
    isOpenAt(now) {
      const hour = new Date(now + 3 * 60 * 60 * 1000).getUTCHours();
      return hour >= 10 && hour < 23;
    },
    specialWindowAt() { return null; },
    nextOpenAt(now) {
      const offset = 3 * 60 * 60 * 1000;
      const msk = new Date(now + offset);
      let next = Date.UTC(msk.getUTCFullYear(), msk.getUTCMonth(), msk.getUTCDate(), 10) - offset;
      if (next <= now) next += 24 * 60 * 60 * 1000;
      return this.isOpenAt(now) ? now : next;
    },
    formatTime() { return ''; },
    formatDate() { return ''; }
  };

  function schedule() {
    return root.QuizSchedule || FALLBACK_SCHEDULE;
  }

  function isOpenAt(now) {
    return schedule().isOpenAt(now);
  }

  function isOpen() {
    return isOpenAt(Date.now());
  }

  function msUntilOpen(now) {
    return Math.max(0, schedule().nextOpenAt(now) - now);
  }

  /* Текст о режиме: во время особого окна — до какого времени тесты открыты без перерыва. */
  function scheduleText(now) {
    const plan = schedule();
    const special = plan.specialWindowAt(now);
    if (special) {
      return `Сейчас тесты открыты круглосуточно — до ${plan.formatTime(special.to)} МСК ${plan.formatDate(special.to)}.`;
    }
    return 'Тесты доступны с 10:00 до 23:00 МСК.';
  }

  function nextOpenLabel(now) {
    const plan = schedule();
    const next = plan.nextOpenAt(now);
    const time = plan.formatTime(next);
    return time ? `${time} МСК` : '10:00 МСК';
  }

  function untilOpenText(now) {
    const minutes = Math.max(1, Math.ceil(msUntilOpen(now) / 60000));
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return hours ? `${hours} ч ${rest} мин` : `${rest} мин`;
  }

  function element(tag, className, text) {
    const node = root.document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function getQuiz(slug) {
    const quizzes = root.ManualQuizzes;
    const quiz = quizzes && Object.prototype.hasOwnProperty.call(quizzes, slug) ? quizzes[slug] : null;
    return quiz && Array.isArray(quiz.questions) && quiz.questions.length ? quiz : null;
  }

  function has(slug) {
    return Boolean(getQuiz(slug));
  }

  function score(questions, answers) {
    return questions.reduce((sum, question, index) =>
      sum + (answers[index] === question.correctIndex ? 1 : 0), 0);
  }

  function isPassed(correct, total) {
    return total > 0 && correct / total >= PASS_RATIO;
  }

  /* Telegram username: 5–32 символа, латиница, цифры и «_», начинается с буквы.
     Принимаем «@name», «name» и ссылки t.me/name. Возвращаем без «@» или ''. */
  function normalizeUsername(value) {
    let text = String(value || '').trim();
    text = text.replace(/^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\//i, '');
    text = text.replace(/^@+/, '').replace(/[/?#].*$/, '');
    return /^[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(text) && !/__/.test(text) && !text.endsWith('_')
      ? text : '';
  }

  function readJson(key) {
    try {
      const value = JSON.parse(root.localStorage.getItem(key) || '{}');
      return value && typeof value === 'object' ? value : {};
    } catch { return {}; }
  }

  function writeJson(key, value) {
    try { root.localStorage.setItem(key, JSON.stringify(value)); }
    catch { /* localStorage can be unavailable in private contexts */ }
  }

  function loadState() {
    const state = readJson(STATE_KEY);
    if (!state.progress || typeof state.progress !== 'object') state.progress = {};
    return state;
  }

  function savedUsername() {
    return normalizeUsername(loadState().username);
  }

  function saveUsername(username) {
    const state = loadState();
    state.username = username;
    writeJson(STATE_KEY, state);
  }

  function getProgress(slug, quiz, username) {
    const progress = loadState().progress[slug];
    if (!progress || progress.username !== username || !Array.isArray(progress.answers)) return null;
    const total = quiz.questions.length;
    const answers = progress.answers.slice(0, total).map((value, index) => {
      const answers = quiz.questions[index].answers;
      return Number.isInteger(value) && value >= 0 && value < answers.length ? value : null;
    });
    const index = Number.isInteger(progress.index) ? Math.min(Math.max(progress.index, 0), total - 1) : 0;
    if (!answers.some((value) => value != null)) return null;
    const answerTimes = Array.isArray(progress.answerTimes)
      ? progress.answerTimes.slice(0, total).map((value) => Number(value) || null) : [];
    return {
      index,
      answers,
      answerTimes,
      startedAt: Number(progress.startedAt) || null,
      sessions: Math.max(parseInt(progress.sessions, 10) || 1, 1)
    };
  }

  function saveProgress() {
    if (!active) return;
    const state = loadState();
    state.progress[active.slug] = {
      username: active.username,
      index: active.index,
      answers: active.answers,
      answerTimes: active.answerTimes,
      startedAt: active.startedAt,
      sessions: active.sessions,
      updatedAt: Date.now()
    };
    writeJson(STATE_KEY, state);
  }

  function clearProgress(slug) {
    const state = loadState();
    delete state.progress[slug];
    writeJson(STATE_KEY, state);
  }

  function saveResult(slug, username, correct, total) {
    const results = readJson(RESULTS_KEY);
    const previous = results[slug];
    if (!previous || !previous.total || correct / total >= previous.correct / previous.total) {
      results[slug] = { username, correct, total, at: Date.now() };
      writeJson(RESULTS_KEY, results);
    }
  }

  function bestResultText(slug) {
    const best = readJson(RESULTS_KEY)[slug];
    if (!best || !best.total) return '';
    return `Лучший результат: ${best.correct}/${best.total}`;
  }

  function answeredCount(answers) {
    return answers.filter((value) => value != null).length;
  }

  function refreshTrigger(trigger) {
    if (!trigger) return;
    const best = trigger.querySelector('.manual-quiz-best');
    if (best) best.textContent = bestResultText(trigger.dataset.slug);
    const status = trigger.querySelector('.manual-quiz-status');
    if (status) {
      const quiz = getQuiz(trigger.dataset.slug);
      const username = savedUsername();
      const progress = quiz && username ? getProgress(trigger.dataset.slug, quiz, username) : null;
      status.textContent = progress
        ? `Не закончен: ${answeredCount(progress.answers)} из ${quiz.questions.length}` : '';
    }
    const hours = trigger.querySelector('.manual-quiz-hours');
    if (hours) {
      const now = Date.now();
      const open = isOpenAt(now);
      const plan = schedule();
      const special = plan.specialWindowAt(now);
      hours.textContent = special
        ? `Открыт круглосуточно до ${plan.formatTime(special.to)} МСК ${plan.formatDate(special.to)}`
        : open ? `Доступен ${HOURS_TEXT}` : `Закрыт · откроется в ${nextOpenLabel(now)}`;
      hours.classList.toggle('is-closed', !open);
      hours.classList.toggle('is-special', Boolean(special));
    }
  }

  function close() {
    if (!active) return;
    if (active.stage === 'quiz') saveProgress();
    root.clearInterval(active.clock);
    root.document.removeEventListener('keydown', active.onKey);
    active.overlay.remove();
    const trigger = active.trigger;
    active = null;
    if (trigger && root.document.contains(trigger)) {
      refreshTrigger(trigger);
      trigger.focus();
    }
  }

  function resetAttempt() {
    active.index = 0;
    active.answers = [];
    active.answerTimes = [];
    active.startedAt = Date.now();
    active.sessions = 1;
  }

  function canSubmit() {
    const location = root.location;
    return Boolean(location && /^https?:$/.test(location.protocol) && typeof root.fetch === 'function');
  }

  function readOutbox() {
    try {
      const list = JSON.parse(root.localStorage.getItem(OUTBOX_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch { return []; }
  }

  function writeOutbox(list) {
    try {
      if (list.length) root.localStorage.setItem(OUTBOX_KEY, JSON.stringify(list.slice(-50)));
      else root.localStorage.removeItem(OUTBOX_KEY);
    } catch { /* localStorage can be unavailable in private contexts */ }
  }

  async function post(payload) {
    try {
      const response = await root.fetch(SUBMIT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.ok) return 'sent';
      if (response.status === 423) return 'closed';
      // 4xx — данные отклонены сервером, повторять бессмысленно.
      return response.status >= 400 && response.status < 500 && response.status !== 429 ? 'rejected' : 'retry';
    } catch { return 'retry'; }
  }

  let flushing = false;
  let flushScheduled = false;
  async function flushOutbox() {
    if (flushing || !canSubmit() || !isOpen()) return;
    flushing = true;
    try {
      const pending = readOutbox();
      if (!pending.length) return;
      const left = [];
      for (const payload of pending) {
        const state = await post(payload);
        if (state === 'retry' || state === 'closed') left.push(payload);
      }
      writeOutbox(left);
    } finally {
      flushing = false;
    }
  }

  async function submitResult(payload) {
    if (!canSubmit()) return 'local';
    await flushOutbox();
    const state = await post(payload);
    if (state === 'retry' || state === 'closed') {
      writeOutbox(readOutbox().concat([payload]));
      return state === 'closed' ? 'closed' : 'queued';
    }
    return state === 'sent' ? 'sent' : 'local';
  }

  function setHeaderUser() {
    active.user.textContent = active.username ? '@' + active.username : '';
  }

  function renderClosed() {
    const { body, quiz } = active;
    const interrupted = active.stage === 'quiz';
    if (interrupted) saveProgress();
    active.stage = 'closed';
    body.replaceChildren();
    const box = element('div', 'manual-quiz-closed');
    const answered = answeredCount(active.answers);
    box.append(
      element('div', 'manual-quiz-closed-icon', '🕙'),
      element('h3', '', interrupted ? 'Время для прохождения закончилось' : 'Тест сейчас недоступен'),
      element('p', '', `Тесты можно проходить с 10:00 до 23:00 по московскому времени. Откроется в ${nextOpenLabel(Date.now())} — через ${untilOpenText(Date.now())}.`)
    );
    if (interrupted && answered) {
      box.appendChild(element('p', 'manual-quiz-closed-note',
        `Ваш прогресс сохранён: отвечено ${answered} из ${quiz.questions.length}. Продолжите после 10:00 МСК.`));
    }
    const done = element('button', 'btn primary', 'Понятно');
    done.type = 'button';
    done.addEventListener('click', close);
    box.appendChild(done);
    body.appendChild(box);
    done.focus();
  }

  /* Если время вышло — показывает экран «закрыто» и возвращает false. */
  function ensureOpen() {
    if (isOpen()) return true;
    renderClosed();
    return false;
  }

  function renderIntro() {
    const { quiz, body, slug } = active;
    active.stage = 'intro';
    body.replaceChildren();

    const intro = element('div', 'manual-quiz-intro');
    intro.append(
      element('h3', '', 'Перед началом теста'),
      element('p', 'manual-quiz-intro-text',
        `${quiz.questions.length} вопросов. Для прохождения нужно не меньше ${Math.ceil(quiz.questions.length * PASS_RATIO)} верных ответов. ${scheduleText(Date.now())} Укажите ваш юзернейм в Telegram — он будет указан в результате.`)
    );

    const label = element('label', 'manual-quiz-field');
    label.appendChild(element('span', 'manual-quiz-field-label', 'Юзернейм в Telegram'));
    const inputWrap = element('span', 'manual-quiz-input-wrap');
    inputWrap.appendChild(element('span', 'manual-quiz-input-prefix', '@'));
    const input = element('input', 'manual-quiz-input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.placeholder = 'username';
    input.maxLength = 64;
    input.value = active.username || savedUsername();
    inputWrap.appendChild(input);
    label.appendChild(inputWrap);
    const error = element('span', 'manual-quiz-field-error hidden',
      'Введите юзернейм Telegram: 5–32 символа, латинские буквы, цифры и «_».');
    label.appendChild(error);
    intro.appendChild(label);

    const resumeInfo = element('p', 'manual-quiz-resume-info hidden');
    intro.appendChild(resumeInfo);

    const actions = element('div', 'manual-quiz-actions intro');
    const primary = element('button', 'btn primary', 'Начать тест');
    primary.type = 'button';
    const restart = element('button', 'btn ghost hidden', 'Начать заново');
    restart.type = 'button';
    actions.append(restart, primary);
    intro.appendChild(actions);
    body.appendChild(intro);

    const updateResume = () => {
      const username = normalizeUsername(input.value);
      const progress = username ? getProgress(slug, quiz, username) : null;
      resumeInfo.classList.toggle('hidden', !progress);
      restart.classList.toggle('hidden', !progress);
      primary.textContent = progress ? 'Продолжить тест' : 'Начать тест';
      if (progress) {
        resumeInfo.textContent =
          `Есть незаконченная попытка: отвечено ${answeredCount(progress.answers)} из ${quiz.questions.length}.`;
      }
      return { username, progress };
    };

    const begin = (fresh) => {
      if (!ensureOpen()) return;
      const { username, progress } = updateResume();
      if (!username) {
        error.classList.remove('hidden');
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      saveUsername(username);
      active.username = username;
      setHeaderUser();
      if (fresh || !progress) {
        clearProgress(slug);
        resetAttempt();
      } else {
        active.index = progress.index;
        active.answers = progress.answers;
        active.answerTimes = progress.answerTimes;
        active.startedAt = progress.startedAt || Date.now();
        active.sessions = progress.sessions + 1;
      }
      active.stage = 'quiz';
      saveProgress();
      renderQuestion();
    };

    input.addEventListener('input', () => {
      error.classList.add('hidden');
      input.removeAttribute('aria-invalid');
      updateResume();
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') { event.preventDefault(); begin(false); }
    });
    primary.addEventListener('click', () => begin(false));
    restart.addEventListener('click', () => begin(true));
    updateResume();
    input.focus();
  }

  function renderQuestion() {
    const { quiz, body, index, answers } = active;
    const question = quiz.questions[index];
    const total = quiz.questions.length;
    body.replaceChildren();

    const progress = element('div', 'manual-quiz-progress');
    progress.append(
      element('span', '', `Вопрос ${index + 1} из ${total}`),
      element('span', '', `Верно: ${score(quiz.questions.slice(0, index), answers)}`)
    );
    const bar = element('div', 'manual-quiz-bar');
    const fill = element('span');
    fill.style.width = `${(index / total) * 100}%`;
    bar.appendChild(fill);

    const text = element('h3', 'manual-quiz-question', question.text);
    const list = element('div', 'manual-quiz-answers');
    const explanation = element('div', 'manual-quiz-explanation hidden');
    const next = element('button', 'btn primary manual-quiz-next hidden',
      index + 1 < total ? 'Следующий вопрос →' : 'Показать результат');
    next.type = 'button';

    const reveal = (answerIndex) => {
      const correct = answerIndex === question.correctIndex;
      Array.from(list.children).forEach((node, nodeIndex) => {
        node.disabled = true;
        if (nodeIndex === question.correctIndex) node.classList.add('correct');
        else if (nodeIndex === answerIndex) node.classList.add('wrong');
      });
      explanation.replaceChildren(
        element('strong', '', correct ? 'Верно!' : 'Неверно.'),
        element('span', '', ' ' + (question.explanation || ''))
      );
      explanation.classList.toggle('is-wrong', !correct);
      explanation.classList.remove('hidden');
      next.classList.remove('hidden');
    };

    question.answers.forEach((answer, answerIndex) => {
      const button = element('button', 'manual-quiz-answer');
      button.type = 'button';
      button.append(
        element('span', 'manual-quiz-letter', String.fromCharCode(65 + answerIndex)),
        element('span', '', answer)
      );
      button.addEventListener('click', () => {
        if (answers[index] != null) return;
        if (!ensureOpen()) return;
        answers[index] = answerIndex;
        active.answerTimes[index] = Date.now();
        saveProgress();
        reveal(answerIndex);
        next.focus();
      });
      list.appendChild(button);
    });

    next.addEventListener('click', () => {
      if (!ensureOpen()) return;
      if (active.index + 1 < total) {
        active.index += 1;
        saveProgress();
        renderQuestion();
      } else {
        renderResult();
      }
    });

    body.append(progress, bar, text, list, explanation, next);
    if (answers[index] != null) {
      reveal(answers[index]);
      next.focus();
    } else {
      const first = list.querySelector('button');
      if (first) first.focus();
    }
  }

  function renderResult() {
    const { quiz, body, answers, slug, username } = active;
    active.stage = 'result';
    const total = quiz.questions.length;
    const correct = score(quiz.questions, answers);
    const passed = isPassed(correct, total);
    clearProgress(slug);
    saveResult(slug, username, correct, total);
    const payload = {
      username,
      slug,
      answers: quiz.questions.map((question, index) => (answers[index] != null ? answers[index] : null)),
      answerTimes: quiz.questions.map((question, index) => active.answerTimes[index] || null),
      startedAt: active.startedAt,
      finishedAt: Date.now(),
      sessions: active.sessions
    };
    body.replaceChildren();

    const result = element('div', 'manual-quiz-result' + (passed ? ' passed' : ' failed'));
    result.append(
      element('div', 'manual-quiz-result-icon', passed ? '✓' : '✕'),
      element('h3', '', passed ? 'Тест пройден' : 'Тест не пройден'),
      element('p', 'manual-quiz-result-user', '@' + username),
      element('p', 'manual-quiz-result-score',
        `${correct} из ${total} · ${Math.round((correct / total) * 100)}%`),
      element('p', 'manual-quiz-result-hint',
        passed ? 'Отличная работа!' : `Для прохождения нужно не меньше ${Math.ceil(total * PASS_RATIO)} верных ответов. Перечитайте мануал и попробуйте снова.`)
    );
    const sendStatus = element('p', 'manual-quiz-send-status', 'Отправляем результат администратору…');
    result.appendChild(sendStatus);
    body.appendChild(result);
    submitResult(payload).then((state) => {
      sendStatus.textContent = state === 'sent'
        ? 'Результат отправлен администратору.'
        : state === 'closed'
          ? `Приём результатов закрыт (${HOURS_TEXT}) — результат сохранён и отправится автоматически.`
          : state === 'queued'
          ? 'Нет связи с сервером — результат сохранён и будет отправлен автоматически.'
          : 'Результат сохранён только на этом устройстве.';
      sendStatus.classList.add(state === 'sent' ? 'is-sent' : 'is-pending');
    });

    const mistakes = quiz.questions
      .map((question, index) => ({ question, index, answer: answers[index] }))
      .filter((entry) => entry.answer !== entry.question.correctIndex);
    if (mistakes.length) {
      const list = element('div', 'manual-quiz-mistakes');
      list.appendChild(element('h4', '', 'Ошибки'));
      mistakes.forEach(({ question, index, answer }) => {
        const item = element('div', 'manual-quiz-mistake');
        item.appendChild(element('strong', '', `${index + 1}. ${question.text}`));
        item.appendChild(element('span', 'wrong', `Ваш ответ: ${answer != null ? question.answers[answer] : '—'}`));
        item.appendChild(element('span', 'correct', `Правильно: ${question.answers[question.correctIndex]}`));
        list.appendChild(item);
      });
      body.appendChild(list);
    }

    const actions = element('div', 'manual-quiz-actions');
    const retry = element('button', 'btn ghost', 'Пройти заново');
    retry.type = 'button';
    retry.addEventListener('click', () => {
      if (!ensureOpen()) return;
      resetAttempt();
      active.stage = 'quiz';
      saveProgress();
      renderQuestion();
    });
    const done = element('button', 'btn primary', 'Закрыть');
    done.type = 'button';
    done.addEventListener('click', close);
    actions.append(retry, done);
    body.appendChild(actions);
    done.focus();
  }

  function start(slug, trigger) {
    const quiz = getQuiz(slug);
    if (!quiz || !root.document) return;
    if (active) close();

    const overlay = element('div', 'manual-quiz-overlay');
    const dialog = element('div', 'manual-quiz-dialog');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', quiz.title);
    const head = element('div', 'manual-quiz-head');
    const titleWrap = element('span', 'manual-quiz-head-title');
    const user = element('small', 'manual-quiz-head-user');
    titleWrap.append(element('span', '', quiz.title), user);
    head.appendChild(titleWrap);
    const closeButton = element('button', 'manual-quiz-close', '✕');
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Закрыть тест (прогресс сохранится)');
    closeButton.title = 'Закрыть — прогресс сохранится';
    closeButton.addEventListener('click', close);
    head.appendChild(closeButton);
    const body = element('div', 'manual-quiz-body');
    dialog.append(head, body);
    overlay.appendChild(dialog);
    overlay.addEventListener('click', (event) => { if (event.target === overlay) close(); });

    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close();
      }
    };
    root.document.addEventListener('keydown', onKey);
    root.document.body.appendChild(overlay);

    active = {
      slug, quiz, overlay, body, trigger, onKey, user,
      stage: 'intro', username: savedUsername(), index: 0, answers: [],
      answerTimes: [], startedAt: null, sessions: 1, clock: null
    };
    // Раз в 20 секунд проверяем, не вышло ли время, пока окно открыто.
    active.clock = root.setInterval(() => {
      if (active && (active.stage === 'intro' || active.stage === 'quiz') && !isOpen()) renderClosed();
    }, 20000);
    if (isOpen()) renderIntro();
    else renderClosed();
  }

  function createButton(slug) {
    const quiz = getQuiz(slug);
    if (!quiz) return null;
    const button = element('button', 'manual-quiz-button');
    button.type = 'button';
    button.dataset.slug = slug;
    const copy = element('span', 'manual-quiz-button-copy');
    copy.append(
      element('strong', '', 'Пройти тест'),
      element('small', '', `${quiz.questions.length} вопросов по этой статье`)
    );
    button.append(
      element('span', 'manual-quiz-button-icon', '✓'),
      copy,
      element('span', 'manual-quiz-hours'),
      element('span', 'manual-quiz-status'),
      element('span', 'manual-quiz-best')
    );
    button.addEventListener('click', () => start(slug, button));
    refreshTrigger(button);
    if (!flushScheduled) {
      flushScheduled = true;
      root.setTimeout(() => { flushOutbox(); }, 1500);
    }
    return button;
  }

  return Object.freeze({
    has, createButton, start, close, score, isPassed, normalizeUsername, isOpenAt, msUntilOpen, PASS_RATIO
  });
});
